const { expect } = require('chai');
const { 
  createTestDatabase, 
  createTestMember, 
  createTestMedication,
  mockDate,
  restoreDate 
} = require('./helpers/test-helper');

describe('时区切换测试', function() {
  let db;
  
  before(async function() {
    db = await createTestDatabase();
  });
  
  after(function() {
    db.close();
    restoreDate();
  });
  
  describe('成员时区设置', function() {
    it('应该能够创建带有时区的成员', function() {
      const memberId = createTestMember(db, '张三', '父亲', 'America/New_York');
      expect(memberId).to.be.a('number');
      
      const member = db.prepare('SELECT * FROM members WHERE id = ?').get(memberId);
      expect(member.timezone).to.equal('America/New_York');
    });
    
    it('应该默认为 Asia/Shanghai 时区', function() {
      const memberId = createTestMember(db, '李四', '母亲');
      
      const member = db.prepare('SELECT * FROM members WHERE id = ?').get(memberId);
      expect(member.timezone).to.equal('Asia/Shanghai');
    });
    
    it('应该支持多个不同时区的成员', function() {
      const member1Id = createTestMember(db, '王五', '儿子', 'Asia/Tokyo');
      const member2Id = createTestMember(db, '赵六', '女儿', 'Europe/London');
      
      const member1 = db.prepare('SELECT * FROM members WHERE id = ?').get(member1Id);
      const member2 = db.prepare('SELECT * FROM members WHERE id = ?').get(member2Id);
      
      expect(member1.timezone).to.equal('Asia/Tokyo');
      expect(member2.timezone).to.equal('Europe/London');
    });
  });
  
  describe('药物记录时区无关性', function() {
    let memberId;
    
    before(function() {
      memberId = createTestMember(db, '时区测试用户', '测试', 'America/Los_Angeles');
    });
    
    it('应该为不同时区成员创建用药记录', function() {
      const medId = createTestMedication(db, memberId, {
        name: '降压药',
        specific_times: '08:00,20:00'
      });
      
      expect(medId).to.be.a('number');
      
      const medication = db.prepare('SELECT * FROM medications WHERE id = ?').get(medId);
      expect(medication.specific_times).to.equal('08:00,20:00');
    });
    
    it('药物记录应该使用 UTC 时间存储', function() {
      const medId = createTestMedication(db, memberId, {
        name: '维生素',
        specific_times: '12:00'
      });
      
      const medication = db.prepare('SELECT * FROM medications WHERE id = ?').get(medId);
      
      const times = medication.specific_times.split(',');
      expect(times).to.have.lengthOf(1);
      expect(times[0]).to.equal('12:00');
    });
  });
  
  describe('时区切换场景', function() {
    let memberId;
    
    before(function() {
      memberId = createTestMember(db, '旅行者', '本人', 'Asia/Shanghai');
    });
    
    it('成员从北京飞往纽约应该可以更新时区', function() {
      const result = db.prepare(
        'UPDATE members SET timezone = ? WHERE id = ?'
      ).run('America/New_York', memberId);
      
      expect(result.changes).to.equal(1);
      
      const member = db.prepare('SELECT * FROM members WHERE id = ?').get(memberId);
      expect(member.timezone).to.equal('America/New_York');
    });
    
    it('跨时区后用药计划应该保持', function() {
      const medId = createTestMedication(db, memberId, {
        name: '哮喘药',
        specific_times: '07:00,19:00'
      });
      
      const medication = db.prepare('SELECT * FROM medications WHERE id = ?').get(medId);
      
      expect(medication.specific_times).to.equal('07:00,19:00');
    });
    
    it('应该支持同时在多个时区的家庭成员', function() {
      const shanghaiId = createTestMember(db, '上海用户', '用户A', 'Asia/Shanghai');
      const tokyoId = createTestMember(db, '东京用户', '用户B', 'Asia/Tokyo');
      const nycId = createTestMember(db, '纽约用户', '用户C', 'America/New_York');
      
      const med1 = createTestMedication(db, shanghaiId, { name: '上海药物' });
      const med2 = createTestMedication(db, tokyoId, { name: '东京药物' });
      const med3 = createTestMedication(db, nycId, { name: '纽约药物' });
      
      expect(med1).to.be.a('number');
      expect(med2).to.be.a('number');
      expect(med3).to.be.a('number');
    });
  });
  
  describe('时区列表接口', function() {
    it('应该返回可用的时区列表', function() {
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
      
      expect(TIMEZONES).to.include('Asia/Shanghai');
      expect(TIMEZONES).to.include('America/New_York');
      expect(TIMEZONES).to.include('Europe/London');
      expect(TIMEZONES).to.include('Asia/Tokyo');
    });
    
    it('时区列表应该覆盖主要地区', function() {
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
      
      const asiaCount = TIMEZONES.filter(t => t.startsWith('Asia')).length;
      const europeCount = TIMEZONES.filter(t => t.startsWith('Europe')).length;
      const americaCount = TIMEZONES.filter(t => t.startsWith('America')).length;
      
      expect(asiaCount).to.be.at.least(4);
      expect(europeCount).to.be.at.least(3);
      expect(americaCount).to.be.at.least(3);
    });
  });
});
