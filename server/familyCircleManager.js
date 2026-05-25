const db = require('./database');

const ROLES = {
  OWNER: 'owner',
  ADMIN: 'admin',
  VIEWER: 'viewer'
};

function createCircle(name, createdByMemberId) {
  const now = new Date().toISOString();
  
  const result = db.prepare(`
    INSERT INTO family_circles (name, created_by, created_at)
    VALUES (?, ?, ?)
  `).run(name, createdByMemberId, now);
  
  const circleId = result.lastInsertRowid;
  
  db.prepare(`
    INSERT INTO family_members (circle_id, member_id, role, joined_at)
    VALUES (?, ?, ?, ?)
  `).run(circleId, createdByMemberId, ROLES.OWNER, now);
  
  return {
    circle_id: circleId,
    name,
    created_by: createdByMemberId,
    created_at: now
  };
}

function joinCircle(circleId, memberId, role = ROLES.VIEWER, invitedBy = null) {
  const existing = db.prepare(`
    SELECT * FROM family_members 
    WHERE circle_id = ? AND member_id = ?
  `).get(circleId, memberId);
  
  if (existing) {
    return { success: false, message: '成员已在家庭圈中', already_member: true };
  }
  
  const now = new Date().toISOString();
  const result = db.prepare(`
    INSERT INTO family_members (circle_id, member_id, role, joined_at)
    VALUES (?, ?, ?, ?)
  `).run(circleId, memberId, role, now);
  
  return {
    success: true,
    joined: true,
    circle_id: circleId,
    member_id: memberId,
    role
  };
}

function leaveCircle(circleId, memberId) {
  const membership = db.prepare(`
    SELECT * FROM family_members 
    WHERE circle_id = ? AND member_id = ?
  `).get(circleId, memberId);
  
  if (!membership) {
    return { success: false, message: '成员不在家庭圈中' };
  }
  
  if (membership.role === ROLES.OWNER) {
    return { 
      success: false, 
      message: '圈主不能退出家庭圈，请先转让圈主或删除家庭圈' 
    };
  }
  
  const result = db.prepare(`
    DELETE FROM family_members 
    WHERE circle_id = ? AND member_id = ?
  `).run(circleId, memberId);
  
  return {
    success: true,
    left: true
  };
}

function getCirclesForMember(memberId) {
  return db.prepare(`
    SELECT 
      fc.*,
      fm.role,
      fm.joined_at,
      (SELECT COUNT(*) FROM family_members WHERE circle_id = fc.id) as member_count
    FROM family_circles fc
    JOIN family_members fm ON fc.id = fm.circle_id
    WHERE fm.member_id = ?
    ORDER BY fc.created_at DESC
  `).all(memberId);
}

function getCircleById(circleId) {
  return db.prepare(`
    SELECT 
      fc.*,
      (SELECT COUNT(*) FROM family_members WHERE circle_id = fc.id) as member_count
    FROM family_circles fc
    WHERE fc.id = ?
  `).get(circleId);
}

function getCircleMembers(circleId) {
  return db.prepare(`
    SELECT 
      fm.*,
      m.name,
      m.relationship,
      m.timezone,
      m.created_at as member_created_at
    FROM family_members fm
    JOIN members m ON fm.member_id = m.id
    WHERE fm.circle_id = ?
    ORDER BY 
      CASE fm.role 
        WHEN 'owner' THEN 1 
        WHEN 'admin' THEN 2 
        ELSE 3 
      END,
      fm.joined_at ASC
  `).all(circleId);
}

function getMemberRole(circleId, memberId) {
  const membership = db.prepare(`
    SELECT role FROM family_members 
    WHERE circle_id = ? AND member_id = ?
  `).get(circleId, memberId);
  
  return membership ? membership.role : null;
}

function hasPermission(circleId, memberId, requiredRoles) {
  const role = getMemberRole(circleId, memberId);
  if (!role) return false;
  return requiredRoles.includes(role);
}

function updateMemberRole(circleId, memberId, newRole, adminMemberId) {
  if (![ROLES.OWNER, ROLES.ADMIN, ROLES.VIEWER].includes(newRole)) {
    return { success: false, message: '无效的角色类型' };
  }
  
  if (!hasPermission(circleId, adminMemberId, [ROLES.OWNER, ROLES.ADMIN])) {
    return { success: false, message: '权限不足' };
  }
  
  const targetMembership = db.prepare(`
    SELECT * FROM family_members 
    WHERE circle_id = ? AND member_id = ?
  `).get(circleId, memberId);
  
  if (!targetMembership) {
    return { success: false, message: '目标成员不在家庭圈中' };
  }
  
  if (targetMembership.role === ROLES.OWNER) {
    return { success: false, message: '不能修改圈主角色' };
  }
  
  db.prepare(`
    UPDATE family_members 
    SET role = ?
    WHERE circle_id = ? AND member_id = ?
  `).run(newRole, circleId, memberId);
  
  return {
    success: true,
    updated: true,
    new_role: newRole
  };
}

function removeMember(circleId, memberId, adminMemberId) {
  if (!hasPermission(circleId, adminMemberId, [ROLES.OWNER, ROLES.ADMIN])) {
    return { success: false, message: '权限不足' };
  }
  
  const targetMembership = db.prepare(`
    SELECT * FROM family_members 
    WHERE circle_id = ? AND member_id = ?
  `).get(circleId, memberId);
  
  if (!targetMembership) {
    return { success: false, message: '目标成员不在家庭圈中' };
  }
  
  if (targetMembership.role === ROLES.OWNER) {
    return { success: false, message: '不能移除圈主' };
  }
  
  db.prepare(`
    DELETE FROM family_members 
    WHERE circle_id = ? AND member_id = ?
  `).run(circleId, memberId);
  
  return {
    success: true,
    removed: true
  };
}

function transferOwnership(circleId, newOwnerId, currentOwnerId) {
  const currentRole = getMemberRole(circleId, currentOwnerId);
  
  if (currentRole !== ROLES.OWNER) {
    return { success: false, message: '只有圈主才能转让所有权' };
  }
  
  const newOwnerMembership = db.prepare(`
    SELECT * FROM family_members 
    WHERE circle_id = ? AND member_id = ?
  `).get(circleId, newOwnerId);
  
  if (!newOwnerMembership) {
    return { success: false, message: '新圈主必须是家庭圈成员' };
  }
  
  const now = new Date().toISOString();
  
  db.prepare(`
    UPDATE family_members 
    SET role = ?
    WHERE circle_id = ? AND member_id = ?
  `).run(ROLES.ADMIN, circleId, currentOwnerId);
  
  db.prepare(`
    UPDATE family_members 
    SET role = ?
    WHERE circle_id = ? AND member_id = ?
  `).run(ROLES.OWNER, circleId, newOwnerId);
  
  return {
    success: true,
    transferred: true,
    new_owner: newOwnerId,
    previous_owner: currentOwnerId
  };
}

function deleteCircle(circleId, ownerMemberId) {
  const role = getMemberRole(circleId, ownerMemberId);
  
  if (role !== ROLES.OWNER) {
    return { success: false, message: '只有圈主才能删除家庭圈' };
  }
  
  db.prepare(`
    DELETE FROM family_members WHERE circle_id = ?
  `).run(circleId);
  
  db.prepare(`
    DELETE FROM family_circles WHERE id = ?
  `).run(circleId);
  
  return {
    success: true,
    deleted: true
  };
}

function getCircleMedications(circleId, memberId) {
  if (!hasPermission(circleId, memberId, [ROLES.OWNER, ROLES.ADMIN, ROLES.VIEWER])) {
    return { success: false, message: '权限不足' };
  }
  
  const circleMembers = getCircleMembers(circleId);
  const memberIds = circleMembers.map(m => m.member_id);
  
  if (memberIds.length === 0) {
    return { success: true, data: [] };
  }
  
  const placeholders = memberIds.map(() => '?').join(',');
  
  const medications = db.prepare(`
    SELECT 
      m.*,
      mem.name as member_name,
      mem.relationship,
      inv.quantity as inventory_quantity,
      inv.unit as inventory_unit,
      inv.low_threshold
    FROM medications m
    JOIN members mem ON m.member_id = mem.id
    LEFT JOIN medication_inventory inv ON m.id = inv.medication_id
    WHERE m.member_id IN (${placeholders})
    ORDER BY mem.name, m.start_date DESC
  `).all(...memberIds);
  
  return {
    success: true,
    data: medications
  };
}

function getCircleTodayRecords(circleId, memberId) {
  if (!hasPermission(circleId, memberId, [ROLES.OWNER, ROLES.ADMIN, ROLES.VIEWER])) {
    return { success: false, message: '权限不足' };
  }
  
  const today = new Date().toISOString().split('T')[0];
  
  const circleMembers = getCircleMembers(circleId);
  const memberIds = circleMembers.map(m => m.member_id);
  
  if (memberIds.length === 0) {
    return { success: true, data: [], stats: { total: 0, taken: 0, missed: 0, pending: 0 } };
  }
  
  const placeholders = memberIds.map(() => '?').join(',');
  
  const records = db.prepare(`
    SELECT 
      mr.*,
      m.name as medication_name,
      m.dosage,
      mem.name as member_name,
      mem.relationship
    FROM medication_records mr
    JOIN medications m ON mr.medication_id = m.id
    JOIN members mem ON m.member_id = mem.id
    WHERE m.member_id IN (${placeholders})
    AND DATE(mr.scheduled_time) = ?
    ORDER BY mem.name, mr.scheduled_time ASC
  `).all(...memberIds, today);
  
  const stats = db.prepare(`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN mr.status = 'taken' THEN 1 ELSE 0 END) as taken,
      SUM(CASE WHEN mr.status = 'missed' THEN 1 ELSE 0 END) as missed,
      SUM(CASE WHEN mr.status = 'pending' THEN 1 ELSE 0 END) as pending
    FROM medication_records mr
    JOIN medications m ON mr.medication_id = m.id
    WHERE m.member_id IN (${placeholders})
    AND DATE(mr.scheduled_time) = ?
  `).get(...memberIds, today);
  
  const byMember = {};
  circleMembers.forEach(cm => {
    byMember[cm.member_id] = {
      member_id: cm.member_id,
      name: cm.name,
      relationship: cm.relationship,
      records: [],
      stats: { total: 0, taken: 0, missed: 0, pending: 0 }
    };
  });
  
  records.forEach(record => {
    if (byMember[record.member_id]) {
      byMember[record.member_id].records.push(record);
      byMember[record.member_id].stats.total++;
      byMember[record.member_id].stats[record.status]++;
    }
  });
  
  return {
    success: true,
    data: records,
    stats: stats || { total: 0, taken: 0, missed: 0, pending: 0 },
    by_member: byMember
  };
}

function getCircleInventoryStatus(circleId, memberId) {
  if (!hasPermission(circleId, memberId, [ROLES.OWNER, ROLES.ADMIN, ROLES.VIEWER])) {
    return { success: false, message: '权限不足' };
  }
  
  const circleMembers = getCircleMembers(circleId);
  const memberIds = circleMembers.map(m => m.member_id);
  
  if (memberIds.length === 0) {
    return { success: true, data: [], low_stock: [] };
  }
  
  const placeholders = memberIds.map(() => '?').join(',');
  
  const inventory = db.prepare(`
    SELECT 
      inv.*,
      m.name as medication_name,
      mem.name as member_name,
      mem.relationship,
      m.times_per_day
    FROM medication_inventory inv
    JOIN medications m ON inv.medication_id = m.id
    JOIN members mem ON m.member_id = mem.id
    WHERE m.member_id IN (${placeholders})
    ORDER BY mem.name, inv.last_updated DESC
  `).all(...memberIds);
  
  const lowStock = inventory.filter(item => 
    item.quantity <= item.low_threshold
  ).map(item => {
    const dailyUsage = item.times_per_day || 1;
    const daysRemaining = item.quantity > 0 ? Math.floor(item.quantity / dailyUsage) : 0;
    return {
      ...item,
      daily_usage: dailyUsage,
      days_remaining: daysRemaining,
      is_critical: daysRemaining <= 3
    };
  });
  
  return {
    success: true,
    data: inventory,
    low_stock: lowStock,
    low_stock_count: lowStock.length,
    critical_count: lowStock.filter(i => i.is_critical).length
  };
}

function getCircleActivity(circleId, memberId, limit = 50) {
  if (!hasPermission(circleId, memberId, [ROLES.OWNER, ROLES.ADMIN, ROLES.VIEWER])) {
    return { success: false, message: '权限不足' };
  }
  
  const circleMembers = getCircleMembers(circleId);
  const memberIds = circleMembers.map(m => m.member_id);
  
  if (memberIds.length === 0) {
    return { success: true, data: [] };
  }
  
  const placeholders = memberIds.map(() => '?').join(',');
  
  const recentRecords = db.prepare(`
    SELECT 
      mr.*,
      m.name as medication_name,
      mem.name as member_name,
      'medication' as activity_type
    FROM medication_records mr
    JOIN medications m ON mr.medication_id = m.id
    JOIN members mem ON m.member_id = mem.id
    WHERE m.member_id IN (${placeholders})
    ORDER BY mr.scheduled_time DESC
    LIMIT ${limit}
  `).all(...memberIds);
  
  const recentPrescriptions = db.prepare(`
    SELECT 
      pr.*,
      mem.name as member_name,
      'prescription' as activity_type
    FROM prescription_records pr
    JOIN members mem ON pr.member_id = mem.id
    WHERE pr.member_id IN (${placeholders})
    ORDER BY pr.created_at DESC
    LIMIT ${limit}
  `).all(...memberIds);
  
  const allActivities = [...recentRecords, ...recentPrescriptions]
    .sort((a, b) => {
      const dateA = new Date(a.scheduled_time || a.created_at);
      const dateB = new Date(b.scheduled_time || b.created_at);
      return dateB - dateA;
    })
    .slice(0, limit);
  
  return {
    success: true,
    data: allActivities
  };
}

function getCircleSummary(circleId, memberId) {
  if (!hasPermission(circleId, memberId, [ROLES.OWNER, ROLES.ADMIN, ROLES.VIEWER])) {
    return { success: false, message: '权限不足' };
  }
  
  const circle = getCircleById(circleId);
  const members = getCircleMembers(circleId);
  const todayRecords = getCircleTodayRecords(circleId, memberId);
  const inventory = getCircleInventoryStatus(circleId, memberId);
  
  if (!todayRecords.success || !inventory.success) {
    return { success: false, message: '获取数据失败' };
  }
  
  return {
    success: true,
    data: {
      circle,
      member_count: members.length,
      today: {
        total: todayRecords.stats.total || 0,
        taken: todayRecords.stats.taken || 0,
        missed: todayRecords.stats.missed || 0,
        pending: todayRecords.stats.pending || 0,
        adherence_rate: todayRecords.stats.total > 0 
          ? Math.round(((todayRecords.stats.taken || 0) / todayRecords.stats.total) * 100) 
          : 0
      },
      inventory: {
        low_stock_count: inventory.low_stock_count || 0,
        critical_count: inventory.critical_count || 0,
        low_stock_items: inventory.low_stock || []
      },
      members
    }
  };
}

module.exports = {
  ROLES,
  createCircle,
  joinCircle,
  leaveCircle,
  getCirclesForMember,
  getCircleById,
  getCircleMembers,
  getMemberRole,
  hasPermission,
  updateMemberRole,
  removeMember,
  transferOwnership,
  deleteCircle,
  getCircleMedications,
  getCircleTodayRecords,
  getCircleInventoryStatus,
  getCircleActivity,
  getCircleSummary
};
