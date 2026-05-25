const express = require('express');
const db = require('../database');
const scheduler = require('../scheduler');
const router = express.Router();

const DEBOUNCE_SECONDS = 120;

function getOrCreateLock(compartment) {
  let lock = db.prepare('SELECT * FROM pillbox_lock WHERE compartment = ?').get(compartment);
  
  if (!lock) {
    db.prepare('INSERT INTO pillbox_lock (compartment) VALUES (?)').run(compartment);
    lock = db.prepare('SELECT * FROM pillbox_lock WHERE compartment = ?').get(compartment);
  }
  
  return lock;
}

function canConfirmAgain(lock) {
  if (!lock.last_confirmed_at) return true;
  
  const lastConfirmed = new Date(lock.last_confirmed_at);
  const now = new Date();
  const diffSeconds = (now - lastConfirmed) / 1000;
  
  return diffSeconds > DEBOUNCE_SECONDS;
}

function isSameRecord(lock, recordId) {
  return lock.last_record_id === recordId;
}

router.get('/status', (req, res) => {
  try {
    const compartments = db.prepare(`
      SELECT p.*, m.name as medication_name, mem.name as member_name
      FROM pillbox_simulator p
      LEFT JOIN medications m ON p.medication_id = m.id
      LEFT JOIN members mem ON m.member_id = mem.id
      ORDER BY p.compartment ASC
    `).all();
    
    if (compartments.length === 0) {
      for (let i = 1; i <= 7; i++) {
        db.prepare('INSERT INTO pillbox_simulator (compartment, is_open) VALUES (?, 0)').run(i);
      }
      const newCompartments = db.prepare('SELECT * FROM pillbox_simulator ORDER BY compartment ASC').all();
      return res.json(newCompartments);
    }
    
    res.json(compartments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/open/:compartment', (req, res) => {
  try {
    const { compartment } = req.params;
    const now = new Date().toISOString();
    
    db.prepare(`
      UPDATE pillbox_simulator 
      SET is_open = 1, last_opened = ? 
      WHERE compartment = ?
    `).run(now, compartment);
    
    const pillboxInfo = db.prepare(`
      SELECT p.*, m.id as medication_id, m.name as medication_name, mr.id as record_id, mr.status as record_status
      FROM pillbox_simulator p
      LEFT JOIN medications m ON p.medication_id = m.id
      LEFT JOIN medication_records mr ON mr.medication_id = m.id 
        AND DATE(mr.scheduled_time) = DATE('now')
        AND mr.status = 'pending'
      WHERE p.compartment = ?
      ORDER BY mr.scheduled_time ASC
      LIMIT 1
    `).get(compartment);
    
    if (pillboxInfo && pillboxInfo.record_id) {
      const lock = getOrCreateLock(compartment);
      
      if (!canConfirmAgain(lock)) {
        setTimeout(() => {
          db.prepare(`
            UPDATE pillbox_simulator 
            SET is_open = 0 
            WHERE compartment = ?
          `).run(compartment);
        }, 5000);
        
        return res.json({
          success: true,
          message: '药盒已打开（防重复确认机制已启用，近期已确认过服药）',
          autoConfirmed: false,
          debounced: true,
          reason: 'duplicate_prevention'
        });
      }
      
      if (isSameRecord(lock, pillboxInfo.record_id)) {
        setTimeout(() => {
          db.prepare(`
            UPDATE pillbox_simulator 
            SET is_open = 0 
            WHERE compartment = ?
          `).run(compartment);
        }, 5000);
        
        return res.json({
          success: true,
          message: '药盒已打开（该剂量已确认过）',
          autoConfirmed: false,
          debounced: true,
          reason: 'already_confirmed'
        });
      }
      
      const result = scheduler.markAsTaken(pillboxInfo.record_id, 'pillbox');
      
      db.prepare(`
        UPDATE pillbox_lock 
        SET last_confirmed_at = ?, last_record_id = ?
        WHERE compartment = ?
      `).run(now, pillboxInfo.record_id, compartment);
      
      setTimeout(() => {
        db.prepare(`
          UPDATE pillbox_simulator 
          SET is_open = 0 
          WHERE compartment = ?
        `).run(compartment);
      }, 5000);
      
      res.json({
        success: true,
        message: '药盒已打开，服药已自动确认',
        autoConfirmed: true,
        medication: pillboxInfo.medication_name
      });
    } else {
      setTimeout(() => {
        db.prepare(`
          UPDATE pillbox_simulator 
          SET is_open = 0 
          WHERE compartment = ?
        `).run(compartment);
      }, 5000);
      
      res.json({
        success: true,
        message: '药盒已打开',
        autoConfirmed: false
      });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/assign', (req, res) => {
  try {
    const { compartment, medication_id } = req.body;
    
    db.prepare(`
      UPDATE pillbox_simulator 
      SET medication_id = ? 
      WHERE compartment = ?
    `).run(medication_id, compartment);
    
    res.json({ message: '分配成功' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
