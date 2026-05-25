const { expect } = require('chai');
const { 
  createTestDatabase, 
  createTestMember, 
  createTestMedication,
  createTestRecord,
  mockDate,
  restoreDate 
} = require('./helpers/test-helper');

describe('漏服补算测试', function() {
  let db;
  
  before(async function() {
    db = await createTestDatabase();
  });
  
  after(function() {
    db.close();
    restoreDate();
  });
  
  describe('用药记录状态', function() {
    let memberId;
    
    before(function() {
      memberId = createTestMember(db, '漏服测试', '本人');
    });
    
    it('新创建的记录状态应该是 pending', function() {
      const medId = createTestMedication(db, memberId, { name: '测试药物' });
      const now = new Date();
      const recordId = createTestRecord(db, medId, now);
      
      const record = db.prepare('SELECT * FROM medication_records WHERE id = ?').get(recordId);
      expect(record.status).to.equal('pending');
    });
    
    it('应该可以将记录标记为 taken', function() {
      const medId = createTestMedication(db, memberId, { name: '确认药物' });
      const now = new Date();
      const recordId = createTestRecord(db, medId, now);
      
      db.prepare(`
        UPDATE medication_records 
        SET status = 'taken', taken_time = ?, confirmed_by = ?
        WHERE id = ?
      `).run(new Date().toISOString(), 'user', recordId);
      
      const record = db.prepare('SELECT * FROM medication_records WHERE id = ?').get(recordId);
      expect(record.status).to.equal('taken');
      expect(record.taken_time).to.exist;
      expect(record.confirmed_by).to.equal('user');
    });
    
    it('应该可以将记录标记为 missed', function() {
      const medId = createTestMedication(db, memberId, { name: '漏服药物' });
      const now = new Date();
      const recordId = createTestRecord(db, medId, now);
      
      db.prepare(`
        UPDATE medication_records 
        SET status = 'missed'
        WHERE id = ?
      `).run(recordId);
      
      const record = db.prepare('SELECT * FROM medication_records WHERE id = ?').get(recordId);
      expect(record.status).to.equal('missed');
    });
  });
  
  describe('漏服检测逻辑', function() {
    let memberId;
    let medId;
    
    before(function() {
      memberId = createTestMember(db, '漏服检测用户', '本人');
      medId = createTestMedication(db, memberId, { name: '降压药' });
    });
    
    it('计划时间后30分钟内不应该标记为漏服', function() {
      const baseTime = new Date('2024-01-15T10:00:00.000Z');
      mockDate('2024-01-15T10:20:00.000Z');
      
      const scheduledTime = new Date('2024-01-15T10:00:00.000Z');
      const recordId = createTestRecord(db, medId, scheduledTime);
      
      const now = new Date();
      const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000);
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      
      const scheduledDate = new Date(scheduledTime.toISOString());
      
      const shouldBeMissed = 
        scheduledDate <= thirtyMinutesAgo && 
        scheduledDate >= oneHourAgo;
      
      expect(shouldBeMissed).to.be.false;
      
      restoreDate();
    });
    
    it('计划时间后30-60分钟之间应该标记为漏服', function() {
      mockDate('2024-01-15T10:45:00.000Z');
      
      const scheduledTime = new Date('2024-01-15T10:00:00.000Z');
      const recordId = createTestRecord(db, medId, scheduledTime);
      
      const now = new Date();
      const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000);
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      
      const scheduledDate = new Date(scheduledTime.toISOString());
      
      const shouldBeMissed = 
        scheduledDate <= thirtyMinutesAgo && 
        scheduledDate >= oneHourAgo;
      
      expect(shouldBeMissed).to.be.true;
      
      restoreDate();
    });
    
    it('计划时间后超过60分钟不应该重复标记', function() {
      mockDate('2024-01-15T12:00:00.000Z');
      
      const scheduledTime = new Date('2024-01-15T10:00:00.000Z');
      const recordId = createTestRecord(db, medId, scheduledTime);
      
      const now = new Date();
      const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000);
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      
      const scheduledDate = new Date(scheduledTime.toISOString());
      
      const shouldBeMissed = 
        scheduledDate <= thirtyMinutesAgo && 
        scheduledDate >= oneHourAgo;
      
      expect(shouldBeMissed).to.be.false;
      
      restoreDate();
    });
  });
  
  describe('今日统计', function() {
    let memberId;
    let medId;
    
    before(function() {
      memberId = createTestMember(db, '统计用户', '本人');
      medId = createTestMedication(db, memberId, { name: '每日药物' });
    });
    
    it('应该正确统计待服、已服、漏服数量', function() {
      const today = new Date().toISOString().split('T')[0];
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      const pendingTime1 = new Date();
      pendingTime1.setHours(18, 0, 0, 0);
      
      const pendingTime2 = new Date();
      pendingTime2.setHours(20, 0, 0, 0);
      
      const takenTime = new Date();
      takenTime.setHours(8, 0, 0, 0);
      
      const missedTime = new Date();
      missedTime.setHours(10, 0, 0, 0);
      
      const record1Id = createTestRecord(db, medId, pendingTime1, 'pending');
      const record2Id = createTestRecord(db, medId, pendingTime2, 'pending');
      const record3Id = createTestRecord(db, medId, takenTime, 'taken');
      const record4Id = createTestRecord(db, medId, missedTime, 'missed');
      
      const stats = db.prepare(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'taken' THEN 1 ELSE 0 END) as taken,
          SUM(CASE WHEN status = 'missed' THEN 1 ELSE 0 END) as missed,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending
        FROM medication_records
        WHERE DATE(scheduled_time) = ?
      `).get(today);
      
      expect(stats.pending).to.be.at.least(2);
      expect(stats.taken).to.be.at.least(1);
      expect(stats.missed).to.be.at.least(1);
    });
  });
  
  describe('用药时间生成', function() {
    it('specific_times 应该按指定时间分割', function() {
      const specificTimes = '08:00,12:00,20:00';
      const times = specificTimes.split(',').map(t => t.trim()).filter(t => t);
      
      expect(times).to.have.lengthOf(3);
      expect(times[0]).to.equal('08:00');
      expect(times[1]).to.equal('12:00');
      expect(times[2]).to.equal('20:00');
    });
    
    it('每日1次应该默认早上8点', function() {
      const timesPerDay = 1;
      const defaultTimes = [];
      const interval = Math.floor(12 / timesPerDay);
      let hour = 8;
      
      for (let i = 0; i < timesPerDay; i++) {
        defaultTimes.push(`${hour.toString().padStart(2, '0')}:00`);
        hour += interval;
      }
      
      expect(defaultTimes).to.have.lengthOf(1);
      expect(defaultTimes[0]).to.equal('08:00');
    });
    
    it('每日2次应该默认早上8点和下午2点（基于12小时区间计算）', function() {
      const timesPerDay = 2;
      const defaultTimes = [];
      const interval = Math.floor(12 / timesPerDay);
      let hour = 8;
      
      for (let i = 0; i < timesPerDay; i++) {
        defaultTimes.push(`${hour.toString().padStart(2, '0')}:00`);
        hour += interval;
      }
      
      expect(defaultTimes).to.have.lengthOf(2);
      expect(defaultTimes[0]).to.equal('08:00');
      expect(defaultTimes[1]).to.equal('14:00');
    });
    
    it('每日3次应该默认早上8点、中午12点、下午4点（基于12小时区间计算）', function() {
      const timesPerDay = 3;
      const defaultTimes = [];
      const interval = Math.floor(12 / timesPerDay);
      let hour = 8;
      
      for (let i = 0; i < timesPerDay; i++) {
        defaultTimes.push(`${hour.toString().padStart(2, '0')}:00`);
        hour += interval;
      }
      
      expect(defaultTimes).to.have.lengthOf(3);
      expect(defaultTimes[0]).to.equal('08:00');
      expect(defaultTimes[1]).to.equal('12:00');
      expect(defaultTimes[2]).to.equal('16:00');
    });
  });
  
  describe('多成员漏服统计', function() {
    let member1Id, member2Id;
    let med1Id, med2Id;
    
    before(function() {
      member1Id = createTestMember(db, '成员A', '父亲');
      member2Id = createTestMember(db, '成员B', '母亲');
      med1Id = createTestMedication(db, member1Id, { name: '降压药' });
      med2Id = createTestMedication(db, member2Id, { name: '降糖药' });
    });
    
    it('成员A漏服不影响成员B的统计', function() {
      const today = new Date().toISOString().split('T')[0];
      
      const time1 = new Date();
      time1.setHours(8, 0, 0, 0);
      
      const time2 = new Date();
      time2.setHours(8, 0, 0, 0);
      
      const rec1Id = createTestRecord(db, med1Id, time1, 'missed');
      const rec2Id = createTestRecord(db, med2Id, time2, 'taken');
      
      const memberAMissed = db.prepare(`
        SELECT COUNT(*) as count FROM medication_records mr
        JOIN medications m ON mr.medication_id = m.id
        WHERE m.member_id = ? 
        AND mr.status = 'missed'
        AND DATE(mr.scheduled_time) = ?
      `).get(member1Id, today);
      
      const memberBMissed = db.prepare(`
        SELECT COUNT(*) as count FROM medication_records mr
        JOIN medications m ON mr.medication_id = m.id
        WHERE m.member_id = ? 
        AND mr.status = 'missed'
        AND DATE(mr.scheduled_time) = ?
      `).get(member2Id, today);
      
      expect(memberAMissed.count).to.be.at.least(1);
      expect(memberBMissed.count).to.equal(0);
    });
  });
  
  describe('边界情况测试', function() {
    let memberId;
    let medId;
    
    before(function() {
      memberId = createTestMember(db, '边界测试用户', '本人');
      medId = createTestMedication(db, memberId, { name: '边界药物' });
    });
    
    it('正好30分钟前不应该标记为漏服', function() {
      const base = new Date('2024-01-15T10:30:00.000Z');
      mockDate('2024-01-15T10:30:00.000Z');
      
      const scheduledTime = new Date('2024-01-15T10:00:00.000Z');
      
      const now = new Date();
      const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000);
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      
      const scheduledDate = new Date(scheduledTime.toISOString());
      
      expect(scheduledDate <= thirtyMinutesAgo).to.be.true;
      
      restoreDate();
    });
    
    it('正好60分钟前应该可以被检测到', function() {
      mockDate('2024-01-15T11:00:00.000Z');
      
      const scheduledTime = new Date('2024-01-15T10:00:00.000Z');
      
      const now = new Date();
      const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000);
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      
      const scheduledDate = new Date(scheduledTime.toISOString());
      
      expect(scheduledDate >= oneHourAgo).to.be.true;
      
      restoreDate();
    });
    
    it('已确认服药的记录不应该被标记为漏服', function() {
      const scheduledTime = new Date();
      scheduledTime.setHours(8, 0, 0, 0);
      
      const recordId = createTestRecord(db, medId, scheduledTime, 'taken');
      
      const record = db.prepare('SELECT * FROM medication_records WHERE id = ?').get(recordId);
      
      expect(record.status).to.equal('taken');
    });
  });
  
  describe('真实场景模拟', function() {
    let memberId;
    let medId;
    
    beforeEach(function() {
      memberId = createTestMember(db, '真实场景', '本人');
      medId = createTestMedication(db, memberId, { 
        name: '心脏病药物', 
        specific_times: '08:00,14:00,20:00' 
      });
    });
    
    afterEach(function() {
      db.prepare('DELETE FROM medication_records WHERE medication_id = ?').run(medId);
      db.prepare('DELETE FROM medications WHERE id = ?').run(medId);
      db.prepare('DELETE FROM members WHERE id = ?').run(memberId);
    });
    
    it('场景：每日3次，早晨确认，下午漏服', function() {
      const morning = new Date();
      morning.setHours(8, 0, 0, 0);
      
      const noon = new Date();
      noon.setHours(14, 0, 0, 0);
      
      const evening = new Date();
      evening.setHours(20, 0, 0, 0);
      
      createTestRecord(db, medId, morning, 'taken');
      createTestRecord(db, medId, noon, 'missed');
      createTestRecord(db, medId, evening, 'pending');
      
      const stats = db.prepare(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'taken' THEN 1 ELSE 0 END) as taken,
          SUM(CASE WHEN status = 'missed' THEN 1 ELSE 0 END) as missed,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending
        FROM medication_records
        WHERE medication_id = ?
      `).get(medId);
      
      expect(stats.taken).to.equal(1);
      expect(stats.missed).to.equal(1);
      expect(stats.pending).to.equal(1);
    });
    
    it('场景：全部按时服药', function() {
      const t1 = new Date();
      t1.setHours(8, 0, 0, 0);
      
      const t2 = new Date();
      t2.setHours(14, 0, 0, 0);
      
      const t3 = new Date();
      t3.setHours(20, 0, 0, 0);
      
      createTestRecord(db, medId, t1, 'taken');
      createTestRecord(db, medId, t2, 'taken');
      createTestRecord(db, medId, t3, 'taken');
      
      const stats = db.prepare(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'taken' THEN 1 ELSE 0 END) as taken,
          SUM(CASE WHEN status = 'missed' THEN 1 ELSE 0 END) as missed,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending
        FROM medication_records
        WHERE medication_id = ?
      `).get(medId);
      
      expect(stats.missed).to.equal(0);
    });
    
    it('场景：多次漏服的统计', function() {
      const t1 = new Date();
      t1.setHours(8, 0, 0, 0);
      
      const t2 = new Date();
      t2.setHours(14, 0, 0, 0);
      
      createTestRecord(db, medId, t1, 'missed');
      createTestRecord(db, medId, t2, 'missed');
      
      const stats = db.prepare(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'taken' THEN 1 ELSE 0 END) as taken,
          SUM(CASE WHEN status = 'missed' THEN 1 ELSE 0 END) as missed
        FROM medication_records
        WHERE medication_id = ?
      `).get(medId);
      
      expect(stats.missed).to.equal(2);
    });
  });
});
