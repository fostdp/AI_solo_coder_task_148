const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

let db = null;
const dbPath = path.join(__dirname, 'medications.db');

async function initDatabase() {
  const SQL = await initSqlJs();
  
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }
  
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
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (member_id) REFERENCES members(id)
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

  db.run(`
    CREATE TABLE IF NOT EXISTS medication_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      medication_id INTEGER NOT NULL,
      scheduled_time DATETIME NOT NULL,
      taken_time DATETIME,
      status TEXT NOT NULL DEFAULT 'pending',
      confirmed_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (medication_id) REFERENCES medications(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_id INTEGER NOT NULL,
      notification_sent INTEGER DEFAULT 0,
      sent_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (record_id) REFERENCES medication_records(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS pillbox_simulator (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      compartment INTEGER NOT NULL,
      is_open INTEGER DEFAULT 0,
      last_opened DATETIME,
      medication_id INTEGER,
      FOREIGN KEY (medication_id) REFERENCES medications(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS prescription_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      image_url TEXT,
      ocr_text TEXT,
      extracted_data TEXT,
      status TEXT DEFAULT 'processing',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (member_id) REFERENCES members(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS medication_inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      medication_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 0,
      unit TEXT DEFAULT 'pill',
      low_threshold INTEGER DEFAULT 10,
      last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_notified DATETIME,
      FOREIGN KEY (medication_id) REFERENCES medications(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS family_circles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS family_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      circle_id INTEGER NOT NULL,
      member_id INTEGER NOT NULL,
      role TEXT DEFAULT 'viewer',
      joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (circle_id) REFERENCES family_circles(id),
      FOREIGN KEY (member_id) REFERENCES members(id)
    )
  `);
  
  saveDatabase();
  console.log('[数据库] 初始化完成');
}

function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(dbPath, buffer);
}

function prepare(sql) {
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
      saveDatabase();
      const lastId = db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
      return { lastInsertRowid: lastId, changes: db.getRowsModified() };
    }
  };
}

function exec(sql) {
  db.exec(sql);
  saveDatabase();
}

function pragma() {
  return null;
}

module.exports = {
  init: initDatabase,
  prepare,
  exec,
  pragma,
  save: saveDatabase
};
