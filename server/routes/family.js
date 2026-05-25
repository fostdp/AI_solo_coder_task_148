const express = require('express');
const router = express.Router();
const db = require('../database');

router.post('/create', (req, res) => {
  try {
    const { name, created_by, created_by_member_id } = req.body;
    const creatorId = created_by || created_by_member_id;
    
    if (!name || !creatorId) {
      return res.status(400).json({ success: false, message: 'name 和 created_by 不能为空' });
    }
    
    const creator = db.prepare('SELECT * FROM members WHERE id = ?').get(creatorId);
    if (!creator) {
      return res.status(404).json({ success: false, message: '创建者不存在' });
    }
    
    const now = new Date().toISOString();
    
    const circleResult = db.prepare(`
      INSERT INTO family_circles (name, created_by, created_at)
      VALUES (?, ?, ?)
    `).run(name, creatorId, now);
    
    const circleId = circleResult.lastInsertRowid;
    
    db.prepare(`
      INSERT INTO family_members (circle_id, member_id, role, joined_at)
      VALUES (?, ?, ?, ?)
    `).run(circleId, creatorId, 'admin', now);
    
    res.json({
      success: true,
      circle: {
        id: circleId,
        name,
        created_by,
        created_at: now,
        member_count: 1
      }
    });
    
  } catch (error) {
    console.error('[家庭圈创建] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/member/:memberId', (req, res) => {
  try {
    const { memberId } = req.params;
    
    const circles = db.prepare(`
      SELECT 
        fc.id as circle_id,
        fc.name,
        fm.role,
        fm.joined_at
      FROM family_circles fc
      JOIN family_members fm ON fc.id = fm.circle_id
      WHERE fm.member_id = ?
      ORDER BY fc.created_at DESC
    `).all(memberId);
    
    const circlesWithCount = circles.map(circle => {
      const memberCount = db.prepare(
        'SELECT COUNT(*) as count FROM family_members WHERE circle_id = ?'
      ).get(circle.circle_id).count;
      
      return {
        ...circle,
        member_count: memberCount
      };
    });
    
    res.json({
      success: true,
      data: circlesWithCount
    });
    
  } catch (error) {
    console.error('[家庭圈列表] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:circleId/summary', (req, res) => {
  try {
    const { circleId } = req.params;
    const { viewer_member_id } = req.query;
    
    const circle = db.prepare('SELECT * FROM family_circles WHERE id = ?').get(circleId);
    if (!circle) {
      return res.status(404).json({ success: false, message: '家庭圈不存在' });
    }
    
    const members = db.prepare(`
      SELECT 
        fm.member_id,
        fm.role,
        m.name,
        m.relationship
      FROM family_members fm
      JOIN members m ON fm.member_id = m.id
      WHERE fm.circle_id = ?
    `).all(circleId);
    
    const memberIds = members.map(m => m.member_id);
    
    const today = new Date().toISOString().split('T')[0];
    const todayRecords = db.prepare(`
      SELECT mr.status
      FROM medication_records mr
      JOIN medications m ON mr.medication_id = m.id
      WHERE m.member_id IN (${memberIds.map(() => '?').join(',')})
      AND DATE(mr.scheduled_time) = ?
    `).all(...memberIds, today);
    
    const takenCount = todayRecords.filter(r => r.status === 'taken').length;
    const totalCount = todayRecords.length;
    
    const lowStockItems = db.prepare(`
      SELECT COUNT(*) as count
      FROM medication_inventory mi
      JOIN medications m ON mi.medication_id = m.id
      WHERE m.member_id IN (${memberIds.map(() => '?').join(',')})
      AND mi.quantity <= mi.low_threshold
    `).get(...memberIds).count;
    
    res.json({
      success: true,
      data: {
        id: circle.id,
        name: circle.name,
        member_count: members.length,
        today_total: totalCount,
        today_taken: takenCount,
        low_stock_count: lowStockItems
      }
    });
    
  } catch (error) {
    console.error('[家庭圈摘要] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:circleId/today-records', (req, res) => {
  try {
    const { circleId } = req.params;
    const { viewer_member_id } = req.query;
    
    const membership = db.prepare(`
      SELECT * FROM family_members 
      WHERE circle_id = ? AND member_id = ?
    `).get(circleId, viewer_member_id);
    
    if (!membership) {
      return res.status(403).json({ success: false, message: '您不在此家庭圈中' });
    }
    
    const members = db.prepare(`
      SELECT 
        fm.member_id,
        m.name as member_name
      FROM family_members fm
      JOIN members m ON fm.member_id = m.id
      WHERE fm.circle_id = ?
    `).all(circleId);
    
    const today = new Date().toISOString().split('T')[0];
    const result = {};
    
    for (const member of members) {
      const records = db.prepare(`
        SELECT 
          mr.id,
          mr.scheduled_time,
          mr.status,
          mr.taken_time,
          m.name as medication_name,
          m.dosage
        FROM medication_records mr
        JOIN medications m ON mr.medication_id = m.id
        WHERE m.member_id = ?
        AND DATE(mr.scheduled_time) = ?
        ORDER BY mr.scheduled_time ASC
      `).all(member.member_id, today);
      
      result[member.member_name] = records;
    }
    
    res.json({
      success: true,
      data: result
    });
    
  } catch (error) {
    console.error('[今日记录] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:circleId/members', (req, res) => {
  try {
    const { circleId } = req.params;
    
    const circle = db.prepare('SELECT * FROM family_circles WHERE id = ?').get(circleId);
    if (!circle) {
      return res.status(404).json({ success: false, message: '家庭圈不存在' });
    }
    
    const members = db.prepare(`
      SELECT 
        fm.member_id,
        fm.role,
        fm.joined_at,
        m.name,
        m.relationship,
        m.timezone
      FROM family_members fm
      JOIN members m ON fm.member_id = m.id
      WHERE fm.circle_id = ?
      ORDER BY fm.joined_at ASC
    `).all(circleId);
    
    res.json({
      success: true,
      data: members
    });
    
  } catch (error) {
    console.error('[成员列表] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:circleId/inventory', (req, res) => {
  try {
    const { circleId } = req.params;
    const { viewer_member_id } = req.query;
    
    const membership = db.prepare(`
      SELECT * FROM family_members 
      WHERE circle_id = ? AND member_id = ?
    `).get(circleId, viewer_member_id);
    
    if (!membership) {
      return res.status(403).json({ success: false, message: '您不在此家庭圈中' });
    }
    
    const inventories = db.prepare(`
      SELECT 
        mi.id,
        mi.medication_id,
        mi.quantity,
        mi.unit,
        mi.low_threshold,
        m.name,
        m.times_per_day,
        mem.name as member_name
      FROM medication_inventory mi
      JOIN medications m ON mi.medication_id = m.id
      JOIN members mem ON m.member_id = mem.id
      JOIN family_members fm ON fm.member_id = m.member_id
      WHERE fm.circle_id = ?
      ORDER BY 
        CASE WHEN mi.quantity <= mi.low_threshold THEN 0 ELSE 1 END,
        mi.quantity ASC
    `).all(circleId);
    
    const data = inventories.map(item => {
      const estimatedDays = item.times_per_day > 0 
        ? Math.floor(item.quantity / item.times_per_day) 
        : null;
      
      return {
        ...item,
        days_remaining: estimatedDays
      };
    });
    
    res.json({
      success: true,
      data
    });
    
  } catch (error) {
    console.error('[家庭圈库存] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:circleId/activity', (req, res) => {
  try {
    const { circleId } = req.params;
    const { viewer_member_id, limit = 30 } = req.query;
    
    const membership = db.prepare(`
      SELECT * FROM family_members 
      WHERE circle_id = ? AND member_id = ?
    `).get(circleId, viewer_member_id);
    
    if (!membership) {
      return res.status(403).json({ success: false, message: '您不在此家庭圈中' });
    }
    
    const members = db.prepare(`
      SELECT member_id FROM family_members WHERE circle_id = ?
    `).all(circleId);
    
    const memberIds = members.map(m => m.member_id);
    
    const today = new Date().toISOString().split('T')[0];
    const activities = [];
    
    const takenRecords = db.prepare(`
      SELECT 
        mr.taken_time as time,
        m.name as medication_name,
        mem.name as member_name
      FROM medication_records mr
      JOIN medications m ON mr.medication_id = m.id
      JOIN members mem ON m.member_id = mem.id
      WHERE m.member_id IN (${memberIds.map(() => '?').join(',')})
      AND mr.status = 'taken'
      AND mr.taken_time IS NOT NULL
      ORDER BY mr.taken_time DESC
      LIMIT ?
    `).all(...memberIds, limit);
    
    for (const record of takenRecords) {
      activities.push({
        type: 'medication_taken',
        time: record.time,
        description: `${record.member_name} 已服用 ${record.medication_name}`
      });
    }
    
    const prescriptionRecords = db.prepare(`
      SELECT 
        pr.created_at as time,
        pr.ocr_text,
        mem.name as member_name
      FROM prescription_records pr
      JOIN members mem ON pr.member_id = mem.id
      WHERE pr.member_id IN (${memberIds.map(() => '?').join(',')})
      ORDER BY pr.created_at DESC
      LIMIT ?
    `).all(...memberIds, limit);
    
    for (const record of prescriptionRecords) {
      activities.push({
        type: 'prescription_created',
        time: record.time,
        description: `${record.member_name} 添加了新处方`
      });
    }
    
    activities.sort((a, b) => new Date(b.time) - new Date(a.time));
    
    res.json({
      success: true,
      data: activities.slice(0, parseInt(limit))
    });
    
  } catch (error) {
    console.error('[活动记录] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:circleId', (req, res) => {
  try {
    const { circleId } = req.params;
    
    const circle = db.prepare('SELECT * FROM family_circles WHERE id = ?').get(circleId);
    if (!circle) {
      return res.status(404).json({ success: false, message: '家庭圈不存在' });
    }
    
    const members = db.prepare(`
      SELECT 
        fm.*,
        m.name,
        m.relationship,
        m.timezone
      FROM family_members fm
      JOIN members m ON fm.member_id = m.id
      WHERE fm.circle_id = ?
    `).all(circleId);
    
    res.json({
      success: true,
      circle: {
        ...circle,
        members,
        member_count: members.length
      }
    });
    
  } catch (error) {
    console.error('[家庭圈详情] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:circleId/invite', (req, res) => {
  try {
    const { circleId } = req.params;
    const { member_id, inviter_id, role = 'viewer' } = req.body;
    
    if (!member_id || !inviter_id) {
      return res.status(400).json({ 
        success: false, 
        message: 'member_id 和 inviter_id 不能为空' 
      });
    }
    
    const circle = db.prepare('SELECT * FROM family_circles WHERE id = ?').get(circleId);
    if (!circle) {
      return res.status(404).json({ success: false, message: '家庭圈不存在' });
    }
    
    const inviter = db.prepare(`
      SELECT * FROM family_members 
      WHERE circle_id = ? AND member_id = ? AND role = 'admin'
    `).get(circleId, inviter_id);
    
    if (!inviter && circle.created_by !== inviter_id) {
      return res.status(403).json({ 
        success: false, 
        message: '只有管理员可以邀请成员' 
      });
    }
    
    const newMember = db.prepare('SELECT * FROM members WHERE id = ?').get(member_id);
    if (!newMember) {
      return res.status(404).json({ success: false, message: '被邀请成员不存在' });
    }
    
    const existing = db.prepare(`
      SELECT * FROM family_members 
      WHERE circle_id = ? AND member_id = ?
    `).get(circleId, member_id);
    
    if (existing) {
      return res.json({ 
        success: true, 
        message: '成员已在家庭圈中',
        member: existing
      });
    }
    
    const now = new Date().toISOString();
    const result = db.prepare(`
      INSERT INTO family_members (circle_id, member_id, role, joined_at)
      VALUES (?, ?, ?, ?)
    `).run(circleId, member_id, role, now);
    
    res.json({
      success: true,
      message: '邀请成功',
      membership: {
        id: result.lastInsertRowid,
        circle_id: circleId,
        member_id,
        role,
        joined_at: now,
        member_name: newMember.name
      }
    });
    
  } catch (error) {
    console.error('[邀请成员] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:circleId/member/:memberId', (req, res) => {
  try {
    const { circleId, memberId } = req.params;
    const { remover_id } = req.body;
    
    const circle = db.prepare('SELECT * FROM family_circles WHERE id = ?').get(circleId);
    if (!circle) {
      return res.status(404).json({ success: false, message: '家庭圈不存在' });
    }
    
    const remover = db.prepare(`
      SELECT * FROM family_members 
      WHERE circle_id = ? AND member_id = ?
    `).get(circleId, remover_id);
    
    if (!remover || remover.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: '只有管理员可以移除成员' 
      });
    }
    
    if (parseInt(memberId) === circle.created_by) {
      return res.status(400).json({ 
        success: false, 
        message: '不能移除家庭圈创建者' 
      });
    }
    
    db.prepare(`
      DELETE FROM family_members 
      WHERE circle_id = ? AND member_id = ?
    `).run(circleId, memberId);
    
    res.json({
      success: true,
      message: '成员已移除'
    });
    
  } catch (error) {
    console.error('[移除成员] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:circleId/member/:memberId/role', (req, res) => {
  try {
    const { circleId, memberId } = req.params;
    const { role, updater_id } = req.body;
    
    if (!role || !['admin', 'editor', 'viewer'].includes(role)) {
      return res.status(400).json({ 
        success: false, 
        message: '无效的角色，可选值：admin, editor, viewer' 
      });
    }
    
    const circle = db.prepare('SELECT * FROM family_circles WHERE id = ?').get(circleId);
    if (!circle) {
      return res.status(404).json({ success: false, message: '家庭圈不存在' });
    }
    
    const updater = db.prepare(`
      SELECT * FROM family_members 
      WHERE circle_id = ? AND member_id = ?
    `).get(circleId, updater_id);
    
    if (!updater || updater.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: '只有管理员可以修改角色' 
      });
    }
    
    db.prepare(`
      UPDATE family_members 
      SET role = ?
      WHERE circle_id = ? AND member_id = ?
    `).run(role, circleId, memberId);
    
    res.json({
      success: true,
      message: '角色已更新',
      new_role: role
    });
    
  } catch (error) {
    console.error('[修改角色] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:circleId/records/:memberId', (req, res) => {
  try {
    const { circleId, memberId } = req.params;
    const { viewer_id, days = 7 } = req.query;
    
    const membership = db.prepare(`
      SELECT * FROM family_members 
      WHERE circle_id = ? AND member_id = ?
    `).get(circleId, viewer_id);
    
    if (!membership) {
      return res.status(403).json({ 
        success: false, 
        message: '您不在此家庭圈中' 
      });
    }
    
    const targetMembership = db.prepare(`
      SELECT * FROM family_members 
      WHERE circle_id = ? AND member_id = ?
    `).get(circleId, memberId);
    
    if (!targetMembership) {
      return res.status(404).json({ 
        success: false, 
        message: '该成员不在此家庭圈中' 
      });
    }
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    
    const records = db.prepare(`
      SELECT 
        mr.*,
        m.name as medication_name,
        m.dosage,
        m.times_per_day,
        m.generic_name
      FROM medication_records mr
      JOIN medications m ON mr.medication_id = m.id
      WHERE m.member_id = ?
      AND mr.scheduled_time >= ?
      ORDER BY mr.scheduled_time DESC
    `).all(memberId, startDate.toISOString());
    
    const stats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN mr.status = 'taken' THEN 1 ELSE 0 END) as taken,
        SUM(CASE WHEN mr.status = 'missed' THEN 1 ELSE 0 END) as missed,
        SUM(CASE WHEN mr.status = 'pending' THEN 1 ELSE 0 END) as pending
      FROM medication_records mr
      JOIN medications m ON mr.medication_id = m.id
      WHERE m.member_id = ?
      AND mr.scheduled_time >= ?
    `).get(memberId, startDate.toISOString());
    
    const adherenceRate = stats.total > 0 
      ? Math.round((stats.taken / stats.total) * 100) 
      : 100;
    
    res.json({
      success: true,
      member: {
        id: memberId,
        role: targetMembership.role
      },
      records: records.slice(0, 50),
      stats: {
        ...stats,
        adherence_rate: adherenceRate,
        days: parseInt(days)
      }
    });
    
  } catch (error) {
    console.error('[查看服药记录] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:circleId/medications/:memberId', (req, res) => {
  try {
    const { circleId, memberId } = req.params;
    const { viewer_id } = req.query;
    
    const membership = db.prepare(`
      SELECT * FROM family_members 
      WHERE circle_id = ? AND member_id = ?
    `).get(circleId, viewer_id);
    
    if (!membership) {
      return res.status(403).json({ 
        success: false, 
        message: '您不在此家庭圈中' 
      });
    }
    
    const today = new Date().toISOString().split('T')[0];
    
    const medications = db.prepare(`
      SELECT * FROM medications 
      WHERE member_id = ? 
      AND start_date <= ? 
      AND (end_date IS NULL OR end_date >= ?)
      ORDER BY created_at DESC
    `).all(memberId, today, today);
    
    const withInventory = medications.map(med => {
      const inventory = db.prepare(
        'SELECT * FROM medication_inventory WHERE medication_id = ?'
      ).get(med.id);
      
      return {
        ...med,
        inventory: inventory || null,
        low_stock: inventory ? inventory.quantity <= inventory.low_threshold : false
      };
    });
    
    res.json({
      success: true,
      medications: withInventory
    });
    
  } catch (error) {
    console.error('[查看药物列表] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/:circleId/alert', (req, res) => {
  try {
    const { circleId } = req.params;
    const { member_id, message, type, sender_id } = req.body;
    
    const sender = db.prepare(`
      SELECT * FROM family_members 
      WHERE circle_id = ? AND member_id = ?
    `).get(circleId, sender_id);
    
    if (!sender) {
      return res.status(403).json({ 
        success: false, 
        message: '您不在此家庭圈中' 
      });
    }
    
    res.json({
      success: true,
      message: '提醒已发送',
      alert: {
        type: type || 'reminder',
        for_member: member_id,
        from_member: sender_id,
        message,
        sent_at: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error('[发送提醒] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:circleId/alerts', (req, res) => {
  try {
    const { circleId } = req.params;
    const { viewer_id } = req.query;
    
    const membership = db.prepare(`
      SELECT * FROM family_members 
      WHERE circle_id = ? AND member_id = ?
    `).get(circleId, viewer_id);
    
    if (!membership) {
      return res.status(403).json({ 
        success: false, 
        message: '您不在此家庭圈中' 
      });
    }
    
    const members = db.prepare(`
      SELECT 
        fm.member_id,
        m.name
      FROM family_members fm
      JOIN members m ON fm.member_id = m.id
      WHERE fm.circle_id = ?
    `).all(circleId);
    
    const memberIds = members.map(m => m.member_id);
    
    const lowStockAlerts = [];
    
    for (const member of members) {
      const lowStockItems = db.prepare(`
        SELECT 
          mi.*,
          m.name as medication_name,
          m.times_per_day
        FROM medication_inventory mi
        JOIN medications m ON mi.medication_id = m.id
        WHERE m.member_id = ?
        AND mi.quantity <= mi.low_threshold
      `).all(member.member_id);
      
      lowStockItems.forEach(item => {
        const estimatedDays = item.times_per_day > 0 
          ? Math.floor(item.quantity / item.times_per_day) 
          : item.quantity;
        
        lowStockAlerts.push({
          type: 'low_stock',
          member_id: member.member_id,
          member_name: member.name,
          medication_id: item.medication_id,
          medication_name: item.medication_name,
          quantity: item.quantity,
          threshold: item.low_threshold,
          estimated_days_left: estimatedDays,
          urgency: item.quantity <= 3 ? 'urgent' : 'warning'
        });
      });
    }
    
    const today = new Date().toISOString().split('T')[0];
    
    const adherenceAlerts = [];
    
    for (const member of members) {
      const stats = db.prepare(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'missed' THEN 1 ELSE 0 END) as missed
        FROM medication_records mr
        JOIN medications m ON mr.medication_id = m.id
        WHERE m.member_id = ?
        AND DATE(mr.scheduled_time) = ?
      `).get(member.member_id, today);
      
      if (stats.missed > 0) {
        adherenceAlerts.push({
          type: 'missed_dose',
          member_id: member.member_id,
          member_name: member.name,
          missed_count: stats.missed,
          urgency: stats.missed >= 2 ? 'urgent' : 'warning'
        });
      }
    }
    
    res.json({
      success: true,
      alerts: [...lowStockAlerts, ...adherenceAlerts],
      low_stock_count: lowStockAlerts.length,
      missed_dose_count: adherenceAlerts.length
    });
    
  } catch (error) {
    console.error('[家庭圈提醒] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
