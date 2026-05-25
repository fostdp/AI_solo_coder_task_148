const db = require('./database');

function getInventoryByMember(memberId) {
  return db.prepare(`
    SELECT 
      inv.*,
      m.name as medication_name,
      m.dosage,
      m.frequency,
      m.times_per_day,
      m.start_date,
      m.end_date
    FROM medication_inventory inv
    JOIN medications m ON inv.medication_id = m.id
    WHERE m.member_id = ?
    ORDER BY inv.last_updated DESC
  `).all(memberId);
}

function getInventoryByMedication(medicationId) {
  return db.prepare(`
    SELECT 
      inv.*,
      m.name as medication_name,
      m.dosage,
      m.frequency,
      m.times_per_day
    FROM medication_inventory inv
    JOIN medications m ON inv.medication_id = m.id
    WHERE inv.medication_id = ?
  `).get(medicationId);
}

function createOrUpdateInventory(medicationId, quantity, unit = 'pill', lowThreshold = 10) {
  const existing = db.prepare(
    'SELECT * FROM medication_inventory WHERE medication_id = ?'
  ).get(medicationId);
  
  const now = new Date().toISOString();
  
  if (existing) {
    db.prepare(`
      UPDATE medication_inventory 
      SET quantity = ?, unit = ?, low_threshold = ?, last_updated = ?
      WHERE medication_id = ?
    `).run(quantity, unit, lowThreshold, now, medicationId);
    
    return { updated: true, id: existing.id };
  } else {
    const result = db.prepare(`
      INSERT INTO medication_inventory 
      (medication_id, quantity, unit, low_threshold, last_updated)
      VALUES (?, ?, ?, ?, ?)
    `).run(medicationId, quantity, unit, lowThreshold, now);
    
    return { created: true, id: result.lastInsertRowid };
  }
}

function addStock(medicationId, amount, unit = 'pill') {
  const inventory = getInventoryByMedication(medicationId);
  const now = new Date().toISOString();
  
  if (inventory) {
    const newQuantity = (inventory.quantity || 0) + amount;
    db.prepare(`
      UPDATE medication_inventory 
      SET quantity = ?, unit = ?, last_updated = ?
      WHERE medication_id = ?
    `).run(newQuantity, unit, now, medicationId);
    
    return { success: true, new_quantity: newQuantity, added: amount };
  }
  
  return { success: false, message: '库存记录不存在' };
}

function deductStock(medicationId, amount) {
  const inventory = getInventoryByMedication(medicationId);
  const now = new Date().toISOString();
  
  if (inventory) {
    const newQuantity = Math.max(0, (inventory.quantity || 0) - amount);
    db.prepare(`
      UPDATE medication_inventory 
      SET quantity = ?, last_updated = ?
      WHERE medication_id = ?
    `).run(newQuantity, now, medicationId);
    
    const isLow = newQuantity <= inventory.low_threshold;
    
    return { 
      success: true, 
      new_quantity: newQuantity, 
      deducted: amount,
      is_low: isLow
    };
  }
  
  return { success: false, message: '库存记录不存在' };
}

function setLowThreshold(medicationId, threshold) {
  const inventory = getInventoryByMedication(medicationId);
  
  if (inventory) {
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE medication_inventory 
      SET low_threshold = ?, last_updated = ?
      WHERE medication_id = ?
    `).run(threshold, now, medicationId);
    
    return { success: true, new_threshold: threshold };
  }
  
  return { success: false, message: '库存记录不存在' };
}

function checkLowStock(memberId = null) {
  let query = `
    SELECT 
      inv.*,
      m.name as medication_name,
      m.member_id,
      mem.name as member_name,
      m.dosage,
      m.times_per_day
    FROM medication_inventory inv
    JOIN medications m ON inv.medication_id = m.id
    JOIN members mem ON m.member_id = mem.id
    WHERE inv.quantity <= inv.low_threshold
  `;
  
  let params = [];
  
  if (memberId) {
    query += ' AND m.member_id = ?';
    params.push(memberId);
  }
  
  const lowStockItems = db.prepare(query).all(...params);
  
  return lowStockItems.map(item => {
    const dailyUsage = item.times_per_day || 1;
    const daysRemaining = item.quantity > 0 ? Math.floor(item.quantity / dailyUsage) : 0;
    
    return {
      ...item,
      daily_usage: dailyUsage,
      days_remaining: daysRemaining,
      is_critical: daysRemaining <= 3,
      is_low: item.quantity <= item.low_threshold
    };
  });
}

function generateRefillReminder(item) {
  const urgency = item.is_critical ? '紧急' : '提醒';
  const urgencyColor = item.is_critical ? '#e74c3c' : '#f39c12';
  
  return {
    type: 'refill_reminder',
    urgency,
    urgency_color: urgencyColor,
    title: `${item.medication_name} 库存不足`,
    message: `${item.member_name} 的 ${item.medication_name} 仅剩余 ${item.quantity}${item.unit}，约可服用 ${item.days_remaining} 天`,
    medication_id: item.medication_id,
    member_id: item.member_id,
    current_quantity: item.quantity,
    days_remaining: item.days_remaining,
    low_threshold: item.low_threshold,
    last_updated: item.last_updated
  };
}

function getRefillReminders(memberId = null) {
  const lowStockItems = checkLowStock(memberId);
  return lowStockItems.map(item => generateRefillReminder(item));
}

function markNotified(medicationId) {
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE medication_inventory 
    SET last_notified = ?
    WHERE medication_id = ?
  `).run(now, medicationId);
  
  return { success: true };
}

function getInventoryStats(memberId) {
  const allInventory = getInventoryByMember(memberId);
  const lowStockItems = checkLowStock(memberId);
  
  let totalValue = 0;
  let daysOfCoverage = Infinity;
  
  allInventory.forEach(inv => {
    if (inv.times_per_day && inv.times_per_day > 0 && inv.quantity > 0) {
      const days = inv.quantity / inv.times_per_day;
      if (days < daysOfCoverage) {
        daysOfCoverage = days;
      }
    }
  });
  
  return {
    total_items: allInventory.length,
    low_stock_count: lowStockItems.length,
    critical_count: lowStockItems.filter(i => i.is_critical).length,
    avg_days_remaining: daysOfCoverage === Infinity ? null : Math.floor(daysOfCoverage),
    low_stock_items: lowStockItems.map(i => ({
      name: i.medication_name,
      quantity: i.quantity,
      days_remaining: i.days_remaining,
      is_critical: i.is_critical
    }))
  };
}

function refillMedication(medicationId, amount, unit = 'pill') {
  const result = addStock(medicationId, amount, unit);
  
  if (result.success) {
    const inventory = getInventoryByMedication(medicationId);
    return {
      success: true,
      message: '补货成功',
      new_quantity: result.new_quantity,
      added: amount,
      unit: inventory.unit,
      daily_usage: inventory.times_per_day || 1,
      estimated_days: Math.floor(result.new_quantity / (inventory.times_per_day || 1))
    };
  }
  
  return result;
}

function deleteInventory(medicationId) {
  const result = db.prepare(
    'DELETE FROM medication_inventory WHERE medication_id = ?'
  ).run(medicationId);
  
  return { success: result.changes > 0, deleted: result.changes };
}

module.exports = {
  getInventoryByMember,
  getInventoryByMedication,
  createOrUpdateInventory,
  addStock,
  deductStock,
  setLowThreshold,
  checkLowStock,
  generateRefillReminder,
  getRefillReminders,
  markNotified,
  getInventoryStats,
  refillMedication,
  deleteInventory
};
