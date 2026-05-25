const express = require('express');
const scheduler = require('../scheduler');
const router = express.Router();

router.get('/pending', (req, res) => {
  try {
    const reminders = scheduler.getPendingReminders();
    res.json(reminders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/clear', (req, res) => {
  try {
    scheduler.clearReminders?.();
    res.json({ message: '提醒队列已清空' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
