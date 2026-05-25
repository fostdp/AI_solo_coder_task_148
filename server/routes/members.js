const express = require('express');
const db = require('../database');
const router = express.Router();

const TIMEZONES = [
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Asia/Hong_Kong',
  'Asia/Taipei',
  'Asia/Seoul',
  'Asia/Dubai',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Moscow',
  'America/New_York',
  'America/Los_Angeles',
  'America/Chicago',
  'America/Toronto',
  'Australia/Sydney',
  'Pacific/Auckland'
];

router.get('/', (req, res) => {
  try {
    const members = db.prepare('SELECT * FROM members ORDER BY created_at DESC').all();
    res.json(members);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/timezones', (req, res) => {
  res.json(TIMEZONES);
});

router.post('/', (req, res) => {
  try {
    const { name, relationship, timezone } = req.body;
    if (!name) {
      return res.status(400).json({ error: '姓名不能为空' });
    }
    
    const selectedTimezone = timezone || 'Asia/Shanghai';
    
    const result = db.prepare(
      'INSERT INTO members (name, relationship, timezone) VALUES (?, ?, ?)'
    ).run(name, relationship || null, selectedTimezone);
    
    res.status(201).json({
      id: result.lastInsertRowid,
      name,
      relationship,
      timezone: selectedTimezone
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', (req, res) => {
  try {
    const { name, relationship, timezone } = req.body;
    const { id } = req.params;
    
    const updates = ['name = ?', 'relationship = ?'];
    const params = [name, relationship || null];
    
    if (timezone) {
      updates.push('timezone = ?');
      params.push(timezone);
    }
    
    params.push(id);
    
    db.prepare(
      `UPDATE members SET ${updates.join(', ')} WHERE id = ?`
    ).run(...params);
    
    res.json({ message: '更新成功' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM members WHERE id = ?').run(id);
    res.json({ message: '删除成功' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
