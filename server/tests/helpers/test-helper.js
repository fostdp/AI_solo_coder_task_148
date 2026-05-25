const initSqlJs = require('sql.js');
const sinon = require('sinon');

let db = null;
let clock = null;

async function createTestDatabase() {
  const SQL = await initSqlJs();
  db = new SQL.Database();
  
  db.run(`
    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      relationship TEXT,
      timezone TEXT DEFAULT 'Asia/Shanghai',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS medications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      generic_name TEXT,
      ingredients TEXT,
      dosage TEXT NOT NULL,
      frequency TEXT NOT NULL,
      times_per_day INTEGER NOT NULL DEFAULT 1,
      specific_times TEXT,
      start_date DATE NOT NULL,
      end_date DATE,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS medication_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      medication_id INTEGER NOT NULL,
      scheduled_time DATETIME NOT NULL,
      taken_time DATETIME,
      status TEXT NOT NULL DEFAULT 'pending',
      confirmed_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_id INTEGER NOT NULL,
      notification_sent INTEGER DEFAULT 0,
      sent_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS pillbox_simulator (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      compartment INTEGER NOT NULL,
      is_open INTEGER DEFAULT 0,
      last_opened DATETIME,
      medication_id INTEGER
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS pillbox_lock (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      compartment INTEGER NOT NULL UNIQUE,
      last_confirmed_at DATETIME,
      last_record_id INTEGER
    )
  `);
  
  return {
    prepare: function(sql) {
      return {
        all: function(...params) {
          const stmt = db.prepare(sql);
          stmt.bind(params);
          const results = [];
          while (stmt.step()) {
            results.push(stmt.getAsObject());
          }
          stmt.free();
          return results;
        },
        get: function(...params) {
          const stmt = db.prepare(sql);
          stmt.bind(params);
          let result = null;
          if (stmt.step()) {
            result = stmt.getAsObject();
          }
          stmt.free();
          return result;
        },
        run: function(...params) {
          db.run(sql, params);
          const lastIdResult = db.exec('SELECT last_insert_rowid() as id');
          const lastId = lastIdResult.length > 0 ? lastIdResult[0].values[0][0] : null;
          return { lastInsertRowid: lastId, changes: db.getRowsModified() };
        }
      };
    },
    exec: function(sql) {
      db.exec(sql);
    },
    close: function() {
      db.close();
    }
  };
}

function mockDate(dateString) {
  if (clock) {
    clock.restore();
  }
  clock = sinon.useFakeTimers(new Date(dateString).getTime());
  return clock;
}

function restoreDate() {
  if (clock) {
    clock.restore();
    clock = null;
  }
}

function advanceTime(ms) {
  if (clock) {
    clock.tick(ms);
  }
}

function createTestMember(db, name, relationship, timezone = 'Asia/Shanghai') {
  const result = db.prepare(
    'INSERT INTO members (name, relationship, timezone) VALUES (?, ?, ?)'
  ).run(name, relationship, timezone);
  return result.lastInsertRowid;
}

function createTestMedication(db, memberId, options = {}) {
  const today = new Date().toISOString().split('T')[0];
  const data = {
    name: options.name || 'Test Medication',
    generic_name: options.generic_name || null,
    ingredients: options.ingredients || null,
    dosage: options.dosage || '1 pill',
    frequency: options.frequency || 'daily',
    times_per_day: options.times_per_day || 1,
    specific_times: options.specific_times || null,
    start_date: options.start_date || today,
    end_date: options.end_date || null,
    notes: options.notes || null
  };
  
  const result = db.prepare(`
    INSERT INTO medications 
    (member_id, name, generic_name, ingredients, dosage, frequency, times_per_day, specific_times, start_date, end_date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    memberId, data.name, data.generic_name, data.ingredients, data.dosage,
    data.frequency, data.times_per_day, data.specific_times,
    data.start_date, data.end_date, data.notes
  );
  
  return result.lastInsertRowid;
}

function createTestRecord(db, medicationId, scheduledTime, status = 'pending') {
  const timeStr = scheduledTime instanceof Date ? scheduledTime.toISOString() : scheduledTime;
  
  const result = db.prepare(`
    INSERT INTO medication_records (medication_id, scheduled_time, status)
    VALUES (?, ?, ?)
  `).run(medicationId, timeStr, status);
  
  return result.lastInsertRowid;
}

function initPillbox(db) {
  for (let i = 1; i <= 7; i++) {
    db.prepare('INSERT INTO pillbox_simulator (compartment, is_open) VALUES (?, 0)').run(i);
  }
}

function createPillboxLock(db, compartment, lastConfirmedAt = null, lastRecordId = null) {
  const timeStr = lastConfirmedAt ? 
    (lastConfirmedAt instanceof Date ? lastConfirmedAt.toISOString() : lastConfirmedAt) : null;
  
  return db.prepare(`
    INSERT INTO pillbox_lock (compartment, last_confirmed_at, last_record_id)
    VALUES (?, ?, ?)
  `).run(compartment, timeStr, lastRecordId);
}

module.exports = {
  createTestDatabase,
  mockDate,
  restoreDate,
  advanceTime,
  createTestMember,
  createTestMedication,
  createTestRecord,
  initPillbox,
  createPillboxLock
};
