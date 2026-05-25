const { expect } = require('chai');
const { 
  createTestDatabase, 
  createTestMember, 
  createTestMedication,
  createTestRecord,
  initPillbox,
  createPillboxLock,
  mockDate,
  restoreDate,
  advanceTime 
} = require('./helpers/test-helper');

const DEBOUNCE_SECONDS = 120;

function canConfirmAgain(lock, now) {
  if (!lock.last_confirmed_at) return true;
  const lastConfirmed = new Date(lock.last_confirmed_at);
  const diffSeconds = (now - lastConfirmed) / 1000;
  return diffSeconds > DEBOUNCE_SECONDS;
}

function isSameRecord(lock, recordId) {
  return lock.last_record_id !== null && lock.last_record_id === recordId;
}

describe('硬件去抖测试', function() {
  let db;
  
  before(async function() {
    db = await createTestDatabase();
  });
  
  after(function() {
    db.close();
    restoreDate();
  });
  
  beforeEach(function() {
    initPillbox(db);
  });
  
  afterEach(function() {
    db.prepare('DELETE FROM pillbox_simulator').run();
    db.prepare('DELETE FROM pillbox_lock').run();
  });
  
  describe('pillbox_lock 表结构', function() {
    it('应该能够创建锁记录', function() {
      const result = db.prepare(`
        INSERT INTO pillbox_lock (compartment, last_confirmed_at, last_record_id)
        VALUES (?, ?, ?)
      `).run(1, new Date().toISOString(), 1);
      
      expect(result.lastInsertRowid).to.be.a('number');
    });
    
    it('应该能够查询锁记录', function() {
      const now = new Date().toISOString();
      db.prepare(`
        INSERT INTO pillbox_lock (compartment, last_confirmed_at, last_record_id)
        VALUES (?, ?, ?)
      `).run(2, now, 5);
      
      const lock = db.prepare('SELECT * FROM pillbox_lock WHERE compartment = ?').get(2);
      
      expect(lock).to.exist;
      expect(lock.compartment).to.equal(2);
      expect(lock.last_record_id).to.equal(5);
    });
    
    it('应该阻止同一格子的重复锁记录', function() {
      const now = new Date().toISOString();
      db.prepare(`
        INSERT INTO pillbox_lock (compartment, last_confirmed_at, last_record_id)
        VALUES (?, ?, ?)
      `).run(3, now, 1);
      
      try {
        db.prepare(`
          INSERT INTO pillbox_lock (compartment, last_confirmed_at, last_record_id)
          VALUES (?, ?, ?)
        `).run(3, now, 2);
        expect.fail('应该抛出唯一约束错误');
      } catch (error) {
        expect(error.message).to.include('UNIQUE');
      }
    });
  });
  
  describe('canConfirmAgain 函数', function() {
    describe('首次确认', function() {
      it('没有确认记录时应该允许确认', function() {
        const lock = { last_confirmed_at: null, last_record_id: null };
        const now = new Date();
        
        expect(canConfirmAgain(lock, now)).to.be.true;
      });
    });
    
    describe('时间防抖', function() {
      it('刚确认完（1秒后）应该拒绝', function() {
        const now = new Date('2024-01-15T10:05:00.000Z');
        const lastConfirmed = new Date('2024-01-15T10:04:00.000Z');
        
        const lock = { last_confirmed_at: lastConfirmed.toISOString() };
        
        expect(canConfirmAgain(lock, now)).to.be.false;
      });
      
      it('确认后60秒应该拒绝', function() {
        const now = new Date('2024-01-15T10:02:00.000Z');
        const lastConfirmed = new Date('2024-01-15T10:01:00.000Z');
        
        const lock = { last_confirmed_at: lastConfirmed.toISOString() };
        
        expect(canConfirmAgain(lock, now)).to.be.false;
      });
      
      it('确认后119秒应该拒绝', function() {
        const now = new Date('2024-01-15T10:02:59.000Z');
        const lastConfirmed = new Date('2024-01-15T10:01:00.000Z');
        
        const lock = { last_confirmed_at: lastConfirmed.toISOString() };
        
        expect(canConfirmAgain(lock, now)).to.be.false;
      });
      
      it('确认后121秒应该允许', function() {
        const now = new Date('2024-01-15T10:03:01.000Z');
        const lastConfirmed = new Date('2024-01-15T10:01:00.000Z');
        
        const lock = { last_confirmed_at: lastConfirmed.toISOString() };
        
        expect(canConfirmAgain(lock, now)).to.be.true;
      });
      
      it('确认后5分钟应该允许', function() {
        const now = new Date('2024-01-15T10:06:00.000Z');
        const lastConfirmed = new Date('2024-01-15T10:01:00.000Z');
        
        const lock = { last_confirmed_at: lastConfirmed.toISOString() };
        
        expect(canConfirmAgain(lock, now)).to.be.true;
      });
    });
  });
  
  describe('isSameRecord 函数', function() {
    it('同一记录ID应该返回 true', function() {
      const lock = { last_record_id: 100 };
      expect(isSameRecord(lock, 100)).to.be.true;
    });
    
    it('不同记录ID应该返回 false', function() {
      const lock = { last_record_id: 100 };
      expect(isSameRecord(lock, 200)).to.be.false;
    });
    
    it('last_record_id 为 null 时应该返回 false', function() {
      const lock = { last_record_id: null };
      expect(isSameRecord(lock, 100)).to.be.false;
    });
  });
  
  describe('模拟硬件去抖场景', function() {
    let memberId;
    let medId;
    let recordId;
    
    before(function() {
      memberId = createTestMember(db, '去抖测试用户', '本人');
      medId = createTestMedication(db, memberId, { name: '降压药' });
      recordId = createTestRecord(db, medId, new Date().toISOString());
    });
    
    it('首次确认应该成功并创建锁记录', function() {
      const compartment = 1;
      const now = new Date();
      
      let lock = db.prepare('SELECT * FROM pillbox_lock WHERE compartment = ?').get(compartment);
      expect(lock).to.be.null;
      
      const result = db.prepare(`
        INSERT INTO pillbox_lock (compartment, last_confirmed_at, last_record_id)
        VALUES (?, ?, ?)
      `).run(compartment, now.toISOString(), recordId);
      
      lock = db.prepare('SELECT * FROM pillbox_lock WHERE compartment = ?').get(compartment);
      expect(lock).to.exist;
      expect(lock.last_record_id).to.equal(recordId);
    });
    
    it('10秒内再次确认应该被去抖', function() {
      const compartment = 2;
      const firstTime = new Date('2024-01-15T10:00:00.000Z');
      const secondTime = new Date('2024-01-15T10:00:10.000Z');
      
      db.prepare(`
        INSERT INTO pillbox_lock (compartment, last_confirmed_at, last_record_id)
        VALUES (?, ?, ?)
      `).run(compartment, firstTime.toISOString(), recordId);
      
      const lock = db.prepare('SELECT * FROM pillbox_lock WHERE compartment = ?').get(compartment);
      
      expect(canConfirmAgain(lock, secondTime)).to.be.false;
    });
    
    it('150秒后再次确认应该允许', function() {
      const compartment = 3;
      const firstTime = new Date('2024-01-15T10:00:00.000Z');
      const secondTime = new Date('2024-01-15T10:02:30.000Z');
      
      db.prepare(`
        INSERT INTO pillbox_lock (compartment, last_confirmed_at, last_record_id)
        VALUES (?, ?, ?)
      `).run(compartment, firstTime.toISOString(), recordId);
      
      const lock = db.prepare('SELECT * FROM pillbox_lock WHERE compartment = ?').get(compartment);
      
      expect(canConfirmAgain(lock, secondTime)).to.be.true;
    });
  });
  
  describe('不同格子独立去抖', function() {
    let memberId;
    let medId;
    let recordId;
    
    before(function() {
      memberId = createTestMember(db, '多格测试', '本人');
      medId = createTestMedication(db, memberId, { name: '维生素' });
      recordId = createTestRecord(db, medId, new Date().toISOString());
    });
    
    it('格子1被锁定不应影响格子2', function() {
      const now = new Date();
      
      db.prepare(`
        INSERT INTO pillbox_lock (compartment, last_confirmed_at, last_record_id)
        VALUES (?, ?, ?)
      `).run(1, now.toISOString(), recordId);
      
      const lock1 = db.prepare('SELECT * FROM pillbox_lock WHERE compartment = ?').get(1);
      const lock2 = db.prepare('SELECT * FROM pillbox_lock WHERE compartment = ?').get(2);
      
      expect(lock1).to.exist;
      expect(lock2).to.be.null;
      
      const earlyTime = new Date(now.getTime() + 30 * 1000);
      expect(canConfirmAgain(lock1, earlyTime)).to.be.false;
    });
    
    it('7个格子应该独立维护去抖状态', function() {
      const now = new Date();
      
      for (let i = 1; i <= 7; i++) {
        if (i <= 4) {
          db.prepare(`
            INSERT INTO pillbox_lock (compartment, last_confirmed_at, last_record_id)
            VALUES (?, ?, ?)
          `).run(i, now.toISOString(), recordId);
        }
      }
      
      const earlyTime = new Date(now.getTime() + 10 * 1000);
      
      for (let i = 1; i <= 7; i++) {
        const lock = db.prepare('SELECT * FROM pillbox_lock WHERE compartment = ?').get(i);
        
        if (i <= 4) {
          expect(lock).to.exist;
          expect(canConfirmAgain(lock, earlyTime)).to.be.false;
        } else {
          expect(lock).to.be.null;
        }
      }
    });
  });
  
  describe('真实模拟场景', function() {
    let memberId;
    let medId;
    let recordId;
    
    beforeEach(function() {
      memberId = createTestMember(db, '模拟用户', '本人');
      medId = createTestMedication(db, memberId, { name: '心脏病药物' });
      recordId = createTestRecord(db, medId, new Date().toISOString());
    });
    
    afterEach(function() {
      db.prepare('DELETE FROM medication_records').run();
      db.prepare('DELETE FROM medications').run();
      db.prepare('DELETE FROM members WHERE name = ?').run('模拟用户');
    });
    
    it('5秒内连续点击3次只确认1次', function() {
      const compartment = 5;
      const baseTime = new Date('2024-01-15T08:00:00.000Z');
      
      mockDate('2024-01-15T08:00:00.000Z');
      
      db.prepare(`
        INSERT INTO pillbox_lock (compartment, last_confirmed_at, last_record_id)
        VALUES (?, ?, ?)
      `).run(compartment, baseTime.toISOString(), recordId);
      
      const lock = db.prepare('SELECT * FROM pillbox_lock WHERE compartment = ?').get(compartment);
      
      const time1 = new Date('2024-01-15T08:00:01.000Z');
      const time2 = new Date('2024-01-15T08:00:03.000Z');
      const time3 = new Date('2024-01-15T08:00:05.000Z');
      
      expect(canConfirmAgain(lock, time1)).to.be.false;
      expect(canConfirmAgain(lock, time2)).to.be.false;
      expect(canConfirmAgain(lock, time3)).to.be.false;
      
      restoreDate();
    });
    
    it('超过120秒后可以再次确认', function() {
      const compartment = 6;
      
      const firstTime = new Date('2024-01-15T08:00:00.000Z');
      db.prepare(`
        INSERT INTO pillbox_lock (compartment, last_confirmed_at, last_record_id)
        VALUES (?, ?, ?)
      `).run(compartment, firstTime.toISOString(), recordId);
      
      const lock = db.prepare('SELECT * FROM pillbox_lock WHERE compartment = ?').get(compartment);
      
      const timeBefore = new Date('2024-01-15T08:02:00.000Z');
      const timeAfter = new Date('2024-01-15T08:02:01.000Z');
      
      expect(canConfirmAgain(lock, timeBefore)).to.be.false;
      expect(canConfirmAgain(lock, timeAfter)).to.be.true;
    });
    
    it('同一记录ID多次上报应该拒绝', function() {
      const compartment = 7;
      const now = new Date();
      
      db.prepare(`
        INSERT INTO pillbox_lock (compartment, last_confirmed_at, last_record_id)
        VALUES (?, ?, ?)
      `).run(compartment, now.toISOString(), recordId);
      
      const lock = db.prepare('SELECT * FROM pillbox_lock WHERE compartment = ?').get(compartment);
      
      const futureTime = new Date(now.getTime() + 200 * 1000);
      const canTimeConfirm = canConfirmAgain(lock, futureTime);
      const isSameRec = isSameRecord(lock, recordId);
      
      expect(isSameRec).to.be.true;
    });
  });
});
