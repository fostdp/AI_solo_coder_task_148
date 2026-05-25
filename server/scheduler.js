const cron = require('node-cron');
const db = require('./database');

let pendingReminders = [];

function generateMedicationTimes(frequency, timesPerDay, specificTimes) {
  if (specificTimes && specificTimes.trim()) {
    return specificTimes.split(',').map(t => t.trim()).filter(t => t);
  }
  
  const defaultTimes = [];
  const interval = Math.floor(12 / timesPerDay);
  let hour = 8;
  
  for (let i = 0; i < timesPerDay; i++) {
    defaultTimes.push(`${hour.toString().padStart(2, '0')}:00`);
    hour += interval;
  }
  
  return defaultTimes;
}

function createTodayRecords() {
  const today = new Date().toISOString().split('T')[0];
  const medications = db.prepare(`
    SELECT m.*, mem.name as member_name 
    FROM medications m 
    JOIN members mem ON m.member_id = mem.id
    WHERE m.start_date <= ? 
    AND (m.end_date IS NULL OR m.end_date >= ?)
  `).all(today, today);

  medications.forEach(med => {
    const times = generateMedicationTimes(med.frequency, med.times_per_day, med.specific_times);
    
    times.forEach(time => {
      const [hours, minutes] = time.split(':').map(Number);
      const scheduledTime = new Date();
      scheduledTime.setHours(hours, minutes, 0, 0);
      
      const existing = db.prepare(`
        SELECT id FROM medication_records 
        WHERE medication_id = ? 
        AND DATE(scheduled_time) = ?
        AND strftime('%H:%M', scheduled_time) = ?
      `).get(med.id, today, time);
      
      if (!existing) {
        const insert = db.prepare(`
          INSERT INTO medication_records (medication_id, scheduled_time, status)
          VALUES (?, ?, 'pending')
        `);
        
        insert.run(med.id, scheduledTime.toISOString());
      }
    });
  });
}

function checkReminders() {
  const now = new Date();
  const nowStr = now.toISOString();
  const fiveMinutesLater = new Date(now.getTime() + 5 * 60 * 1000).toISOString();

  const records = db.prepare(`
    SELECT 
      mr.*,
      m.name as medication_name,
      m.dosage,
      mem.name as member_name
    FROM medication_records mr
    JOIN medications m ON mr.medication_id = m.id
    JOIN members mem ON m.member_id = mem.id
    WHERE mr.status = 'pending'
    AND mr.scheduled_time >= ?
    AND mr.scheduled_time <= ?
    AND NOT EXISTS (
      SELECT 1 FROM reminders r 
      WHERE r.record_id = mr.id AND r.notification_sent = 1
    )
  `).all(nowStr, fiveMinutesLater);

  records.forEach(record => {
    const reminderExists = pendingReminders.some(r => r.recordId === record.id);
    
    if (!reminderExists) {
      pendingReminders.push({
        recordId: record.id,
        medicationName: record.medication_name,
        dosage: record.dosage,
        memberName: record.member_name,
        scheduledTime: record.scheduled_time
      });
      
      db.prepare(`
        INSERT INTO reminders (record_id, notification_sent, sent_at)
        VALUES (?, 1, ?)
      `).run(record.id, nowStr);
      
      console.log(`[提醒队列] 加入: ${record.member_name} - ${record.medication_name} (${record.dosage}) 于 ${record.scheduled_time}`);
    }
  });
}

function markAsTaken(recordId, confirmedBy = 'user') {
  const record = db.prepare('SELECT * FROM medication_records WHERE id = ?').get(recordId);
  
  if (!record) {
    return { success: false, message: '记录不存在' };
  }
  
  db.prepare(`
    UPDATE medication_records 
    SET status = 'taken', taken_time = ?, confirmed_by = ?
    WHERE id = ?
  `).run(new Date().toISOString(), confirmedBy, recordId);
  
  pendingReminders = pendingReminders.filter(r => r.recordId !== recordId);
  
  return { success: true, message: '服药确认成功' };
}

function getPendingReminders() {
  const reminders = [...pendingReminders];
  return reminders;
}

function getTodayStats() {
  const today = new Date().toISOString().split('T')[0];
  
  const stats = db.prepare(`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN status = 'taken' THEN 1 ELSE 0 END) as taken,
      SUM(CASE WHEN status = 'missed' THEN 1 ELSE 0 END) as missed,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending
    FROM medication_records
    WHERE DATE(scheduled_time) = ?
  `).get(today);
  
  return stats || { total: 0, taken: 0, missed: 0, pending: 0 };
}

function markMissedDoses() {
  const now = new Date().toISOString();
  const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  
  const result = db.prepare(`
    UPDATE medication_records 
    SET status = 'missed'
    WHERE status = 'pending'
    AND scheduled_time <= ?
    AND scheduled_time >= ?
  `).run(thirtyMinutesAgo, oneHourAgo);
  
  if (result && result.changes > 0) {
    console.log(`[漏服检测] 标记了 ${result.changes} 条漏服记录`);
  }
}

function start() {
  createTodayRecords();
  console.log('[调度器] 已初始化今日用药记录');
  
  cron.schedule('* * * * *', () => {
    checkReminders();
    markMissedDoses();
  });
  
  cron.schedule('0 0 * * *', () => {
    createTodayRecords();
    console.log('[调度器] 已创建新一天的用药记录');
  });
  
  console.log('[调度器] 已启动，每分钟检查一次提醒');
}

module.exports = {
  start,
  getPendingReminders,
  markAsTaken,
  getTodayStats,
  createTodayRecords
};
