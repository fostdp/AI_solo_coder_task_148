const express = require('express');
const db = require('../database');
const scheduler = require('../scheduler');
const router = express.Router();

router.get('/today', (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const records = db.prepare(`
      SELECT 
        mr.*,
        m.name as medication_name,
        m.dosage,
        mem.name as member_name
      FROM medication_records mr
      JOIN medications m ON mr.medication_id = m.id
      JOIN members mem ON m.member_id = mem.id
      WHERE DATE(mr.scheduled_time) = ?
      ORDER BY mr.scheduled_time ASC
    `).all(today);
    
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/take', (req, res) => {
  try {
    const { id } = req.params;
    const { confirmed_by } = req.body;
    const result = scheduler.markAsTaken(parseInt(id), confirmed_by || 'user');
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/stats', (req, res) => {
  try {
    const stats = scheduler.getTodayStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/history', (req, res) => {
  try {
    const { days = 7 } = req.query;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    
    const records = db.prepare(`
      SELECT 
        mr.*,
        m.name as medication_name,
        m.dosage,
        mem.name as member_name
      FROM medication_records mr
      JOIN medications m ON mr.medication_id = m.id
      JOIN members mem ON m.member_id = mem.id
      WHERE mr.scheduled_time >= ?
      ORDER BY mr.scheduled_time DESC
    `).all(since);
    
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
