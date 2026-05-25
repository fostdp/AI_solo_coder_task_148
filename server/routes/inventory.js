const express = require('express');
const router = express.Router();
const db = require('../database');

router.get('/', (req, res) => {
  try {
    const inventories = db.prepare(`
      SELECT 
        mi.*,
        m.name,
        m.member_id,
        m.dosage,
        m.times_per_day,
        m.specific_times,
        mem.name as member_name
      FROM medication_inventory mi
      JOIN medications m ON mi.medication_id = m.id
      JOIN members mem ON m.member_id = mem.id
      ORDER BY 
        CASE WHEN mi.quantity <= mi.low_threshold THEN 0 ELSE 1 END,
        mi.quantity ASC
    `).all();
    
    const lowStockCount = inventories.filter(i => i.quantity <= i.low_threshold).length;
    
    res.json({
      success: true,
      data: inventories,
      stats: {
        total: inventories.length,
        low_stock: lowStockCount
      }
    });
    
  } catch (error) {
    console.error('[库存列表] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/medication/:medicationId', (req, res) => {
  try {
    const { medicationId } = req.params;
    
    const inventory = db.prepare(`
      SELECT 
        mi.*,
        m.name,
        m.times_per_day,
        mem.name as member_name
      FROM medication_inventory mi
      JOIN medications m ON mi.medication_id = m.id
      JOIN members mem ON m.member_id = mem.id
      WHERE mi.medication_id = ?
    `).get(medicationId);
    
    if (!inventory) {
      return res.json({
        success: true,
        data: null
      });
    }
    
    res.json({
      success: true,
      data: {
        quantity: inventory.quantity,
        unit: inventory.unit,
        low_threshold: inventory.low_threshold,
        medication_id: inventory.medication_id
      }
    });
    
  } catch (error) {
    console.error('[单个库存查询] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/low-stock', (req, res) => {
  try {
    const lowStockItems = db.prepare(`
      SELECT 
        mi.*,
        m.name,
        m.times_per_day,
        mem.name as member_name
      FROM medication_inventory mi
      JOIN medications m ON mi.medication_id = m.id
      JOIN members mem ON m.member_id = mem.id
      WHERE mi.quantity <= mi.low_threshold
      ORDER BY mi.quantity ASC
    `).all();
    
    const data = lowStockItems.map(item => {
      const estimatedDays = item.times_per_day > 0 
        ? Math.floor(item.quantity / item.times_per_day) 
        : item.quantity;
      
      return {
        id: item.id,
        medication_id: item.medication_id,
        name: item.name,
        member_name: item.member_name,
        quantity: item.quantity,
        unit: item.unit,
        low_threshold: item.low_threshold,
        days_remaining: estimatedDays,
        is_critical: item.quantity <= 3
      };
    });
    
    res.json({
      success: true,
      data
    });
    
  } catch (error) {
    console.error('[低库存列表] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/add-stock', (req, res) => {
  try {
    const { medication_id, quantity, unit, low_threshold } = req.body;
    
    if (!medication_id) {
      return res.status(400).json({ success: false, message: 'medication_id 不能为空' });
    }
    
    const medication = db.prepare('SELECT * FROM medications WHERE id = ?').get(medication_id);
    if (!medication) {
      return res.status(404).json({ success: false, message: '药物不存在' });
    }
    
    const now = new Date().toISOString();
    
    const existingInventory = db.prepare(
      'SELECT * FROM medication_inventory WHERE medication_id = ?'
    ).get(medication_id);
    
    if (existingInventory) {
      db.prepare(`
        UPDATE medication_inventory 
        SET quantity = ?, unit = ?, low_threshold = ?, last_updated = ?
        WHERE medication_id = ?
      `).run(
        quantity || existingInventory.quantity,
        unit || existingInventory.unit,
        low_threshold || existingInventory.low_threshold,
        now,
        medication_id
      );
    } else {
      db.prepare(`
        INSERT INTO medication_inventory 
        (medication_id, quantity, unit, low_threshold, last_updated)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        medication_id,
        quantity || 0,
        unit || '片',
        low_threshold || 7,
        now
      );
    }
    
    const updatedInventory = db.prepare(
      'SELECT * FROM medication_inventory WHERE medication_id = ?'
    ).get(medication_id);
    
    res.json({
      success: true,
      data: updatedInventory
    });
    
  } catch (error) {
    console.error('[设置库存] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:memberId', (req, res) => {
  try {
    const { memberId } = req.params;
    
    const inventories = db.prepare(`
      SELECT 
        mi.*,
        m.name as medication_name,
        m.dosage,
        m.times_per_day,
        m.specific_times,
        mem.name as member_name
      FROM medication_inventory mi
      JOIN medications m ON mi.medication_id = m.id
      JOIN members mem ON m.member_id = mem.id
      WHERE m.member_id = ?
      ORDER BY 
        CASE WHEN mi.quantity <= mi.low_threshold THEN 0 ELSE 1 END,
        mi.quantity ASC
    `).all(memberId);
    
    const lowStockCount = inventories.filter(i => i.quantity <= i.low_threshold).length;
    
    res.json({
      success: true,
      inventories,
      stats: {
        total: inventories.length,
        low_stock: lowStockCount,
        needs_refill: lowStockCount > 0
      }
    });
    
  } catch (error) {
    console.error('[库存查询] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/update', (req, res) => {
  try {
    const { medication_id, quantity, unit, low_threshold, change, operation } = req.body;
    
    if (!medication_id) {
      return res.status(400).json({ success: false, message: 'medication_id 不能为空' });
    }
    
    const medication = db.prepare('SELECT * FROM medications WHERE id = ?').get(medication_id);
    if (!medication) {
      return res.status(404).json({ success: false, message: '药物不存在' });
    }
    
    let existingInventory = db.prepare(
      'SELECT * FROM medication_inventory WHERE medication_id = ?'
    ).get(medication_id);
    
    const now = new Date().toISOString();
    
    if (!existingInventory) {
      const result = db.prepare(`
        INSERT INTO medication_inventory 
        (medication_id, quantity, unit, low_threshold, last_updated)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        medication_id,
        quantity || 0,
        unit || '片',
        low_threshold || 7,
        now
      );
      
      existingInventory = db.prepare(
        'SELECT * FROM medication_inventory WHERE id = ?'
      ).get(result.lastInsertRowid);
      
    } else {
      let newQuantity;
      
      if (operation === 'consume') {
        newQuantity = Math.max(0, existingInventory.quantity - (change || 1));
      } else if (operation === 'refill') {
        newQuantity = existingInventory.quantity + (change || 30);
      } else if (quantity !== undefined) {
        newQuantity = quantity;
      } else {
        newQuantity = existingInventory.quantity;
      }
      
      db.prepare(`
        UPDATE medication_inventory 
        SET quantity = ?, unit = ?, low_threshold = ?, last_updated = ?
        WHERE medication_id = ?
      `).run(
        newQuantity,
        unit || existingInventory.unit,
        low_threshold || existingInventory.low_threshold,
        now,
        medication_id
      );
      
      existingInventory = db.prepare(
        'SELECT * FROM medication_inventory WHERE medication_id = ?'
      ).get(medication_id);
    }
    
    const isLow = existingInventory.quantity <= existingInventory.low_threshold;
    
    res.json({
      success: true,
      inventory: existingInventory,
      alerts: isLow ? ['库存不足，请及时补药'] : []
    });
    
  } catch (error) {
    console.error('[库存更新] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/consume', (req, res) => {
  try {
    const { medication_id, amount = 1 } = req.body;
    
    if (!medication_id) {
      return res.status(400).json({ success: false, message: 'medication_id 不能为空' });
    }
    
    const inventory = db.prepare(
      'SELECT * FROM medication_inventory WHERE medication_id = ?'
    ).get(medication_id);
    
    if (!inventory) {
      return res.status(404).json({ success: false, message: '库存记录不存在' });
    }
    
    const newQuantity = Math.max(0, inventory.quantity - amount);
    const now = new Date().toISOString();
    
    db.prepare(`
      UPDATE medication_inventory 
      SET quantity = ?, last_updated = ?
      WHERE medication_id = ?
    `).run(newQuantity, now, medication_id);
    
    const isLow = newQuantity <= inventory.low_threshold;
    
    let message = `消耗 ${amount} ${inventory.unit}`;
    let shouldNotify = false;
    
    if (isLow && !inventory.last_notified) {
      shouldNotify = true;
      db.prepare(`
        UPDATE medication_inventory 
        SET last_notified = ?
        WHERE medication_id = ?
      `).run(now, medication_id);
    } else if (!isLow && inventory.last_notified) {
      db.prepare(`
        UPDATE medication_inventory 
        SET last_notified = NULL
        WHERE medication_id = ?
      `).run(medication_id);
    }
    
    res.json({
      success: true,
      quantity: newQuantity,
      is_low_stock: isLow,
      should_notify: shouldNotify,
      message
    });
    
  } catch (error) {
    console.error('[消耗库存] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/refill', (req, res) => {
  try {
    const { medication_id, amount = 30 } = req.body;
    
    if (!medication_id) {
      return res.status(400).json({ success: false, message: 'medication_id 不能为空' });
    }
    
    const inventory = db.prepare(
      'SELECT * FROM medication_inventory WHERE medication_id = ?'
    ).get(medication_id);
    
    if (!inventory) {
      return res.status(404).json({ success: false, message: '库存记录不存在' });
    }
    
    const newQuantity = inventory.quantity + amount;
    const now = new Date().toISOString();
    
    db.prepare(`
      UPDATE medication_inventory 
      SET quantity = ?, last_updated = ?, last_notified = NULL
      WHERE medication_id = ?
    `).run(newQuantity, now, medication_id);
    
    res.json({
      success: true,
      quantity: newQuantity,
      previous_quantity: inventory.quantity,
      added: amount,
      message: `已补充 ${amount} ${inventory.unit}`
    });
    
  } catch (error) {
    console.error('[补充库存] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/alerts/:memberId', (req, res) => {
  try {
    const { memberId } = req.params;
    
    const lowStockItems = db.prepare(`
      SELECT 
        mi.*,
        m.name as medication_name,
        m.dosage,
        m.times_per_day,
        m.specific_times,
        mem.name as member_name
      FROM medication_inventory mi
      JOIN medications m ON mi.medication_id = m.id
      JOIN members mem ON m.member_id = mem.id
      WHERE m.member_id = ?
      AND mi.quantity <= mi.low_threshold
      ORDER BY mi.quantity ASC
    `).all(memberId);
    
    const alerts = lowStockItems.map(item => {
      const estimatedDays = item.times_per_day > 0 
        ? Math.floor(item.quantity / item.times_per_day) 
        : item.quantity;
      
      return {
        type: 'low_stock',
        medication_id: item.medication_id,
        medication_name: item.medication_name,
        quantity: item.quantity,
        unit: item.unit,
        threshold: item.low_threshold,
        estimated_days_left: estimatedDays,
        urgency: item.quantity <= 3 ? 'urgent' : 'warning',
        message: estimatedDays > 0 
          ? `库存不足，还能吃约 ${estimatedDays} 天` 
          : '库存已用完，请立即补药'
      };
    });
    
    res.json({
      success: true,
      alerts,
      count: alerts.length
    });
    
  } catch (error) {
    console.error('[库存提醒] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/initialize', (req, res) => {
  try {
    const { medication_id, quantity = 30, unit = '片', low_threshold = 7 } = req.body;
    
    if (!medication_id) {
      return res.status(400).json({ success: false, message: 'medication_id 不能为空' });
    }
    
    const medication = db.prepare('SELECT * FROM medications WHERE id = ?').get(medication_id);
    if (!medication) {
      return res.status(404).json({ success: false, message: '药物不存在' });
    }
    
    const existing = db.prepare(
      'SELECT * FROM medication_inventory WHERE medication_id = ?'
    ).get(medication_id);
    
    if (existing) {
      return res.json({
        success: true,
        inventory: existing,
        message: '库存已存在'
      });
    }
    
    const now = new Date().toISOString();
    const result = db.prepare(`
      INSERT INTO medication_inventory 
      (medication_id, quantity, unit, low_threshold, last_updated)
      VALUES (?, ?, ?, ?, ?)
    `).run(medication_id, quantity, unit, low_threshold, now);
    
    const inventory = db.prepare(
      'SELECT * FROM medication_inventory WHERE id = ?'
    ).get(result.lastInsertRowid);
    
    res.json({
      success: true,
      inventory,
      message: '库存初始化成功'
    });
    
  } catch (error) {
    console.error('[库存初始化] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
