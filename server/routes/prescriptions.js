const express = require('express');
const router = express.Router();
const db = require('../database');
const parser = require('../prescriptionParser');

const prescriptionSamples = {
  sample1: {
    name: '高血压处方示例',
    content: `处方笺
姓名：张三 性别：男 年龄：65岁
诊断：原发性高血压

用药指导：
1. 氨氯地平 5mg 每日1次 晨起服用
2. 缬沙坦 80mg 每日1次 早餐后
3. 阿司匹林 100mg 每日1次 睡前

医师签名：王医生
日期：2024-01-15`
  },
  sample2: {
    name: '糖尿病处方示例',
    content: `处方
姓名：李四 性别：女 年龄：58岁
诊断：2型糖尿病

处方内容：
- 二甲双胍 500mg 每日3次 餐后服
- 格列美脲 2mg 每日1次 早餐前
- 阿卡波糖 50mg 每日3次 第一口饭时服

医师：李医生
日期：2024-01-20`
  },
  sample3: {
    name: '感冒药处方示例',
    content: `门诊处方
姓名：王五 性别：男 年龄：30岁
诊断：上呼吸道感染

用药：
1. 阿莫西林 0.5g 每日3次 饭后服 连用7天
2. 泰诺 1片 每日3次 必要时
3. 布洛芬 200mg 发热时服用 每6小时不超过1次

医师：赵医生
日期：2024-02-01`
  },
  sample4: {
    name: '心脏病处方示例',
    content: `处方单
姓名：赵六 性别：男 年龄：70岁
诊断：冠心病、高脂血症

药物治疗方案：
- 阿托伐他汀 20mg 每晚睡前
- 氯吡格雷 75mg 每日1次
- 美托洛尔 25mg 每日2次 早晚
- 硝酸甘油 0.5mg 胸痛发作时舌下含服

主任医师：孙医生
日期：2024-01-25`
  }
};

router.get('/samples/list', (req, res) => {
  res.json({
    success: true,
    data: prescriptionSamples
  });
});

router.post('/parse-text', async (req, res) => {
  try {
    const { text, member_id } = req.body;
    
    if (!text) {
      return res.status(400).json({ success: false, message: '处方文本不能为空' });
    }
    
    const medications = parser.parsePrescriptionText(text);
    
    res.json({
      success: true,
      data: {
        drugs: medications,
        ocr_text: text,
        confidence: medications.length > 0 ? 0.9 : 0.3
      }
    });
    
  } catch (error) {
    console.error('[处方文本解析] 错误:', error);
    res.status(500).json({ success: false, message: '解析失败: ' + error.message });
  }
});

router.post('/recognize', async (req, res) => {
  try {
    const { member_id, image, text } = req.body;
    
    if (!member_id) {
      return res.status(400).json({ success: false, message: 'member_id 不能为空' });
    }
    
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(member_id);
    if (!member) {
      return res.status(404).json({ success: false, message: '成员不存在' });
    }
    
    let parsedResult;
    
    if (image) {
      parsedResult = await parser.parsePrescriptionFromImage(image);
    } else if (text) {
      const medications = parser.parsePrescriptionText(text);
      parsedResult = {
        ocr_text: text,
        medications: medications.length > 0 ? medications : [],
        confidence: medications.length > 0 ? 0.9 : 0.3
      };
    } else {
      parsedResult = {
        ocr_text: '',
        medications: [],
        confidence: 0
      };
    }
    
    const result = db.prepare(`
      INSERT INTO prescription_records 
      (member_id, ocr_text, extracted_data, status)
      VALUES (?, ?, ?, ?)
    `).run(
      member_id,
      parsedResult.ocr_text,
      JSON.stringify(parsedResult.medications),
      'completed'
    );
    
    res.json({
      success: true,
      prescription_id: result.lastInsertRowid,
      ocr_text: parsedResult.ocr_text,
      medications: parsedResult.medications,
      confidence: parsedResult.confidence
    });
    
  } catch (error) {
    console.error('[处方识别] 错误:', error);
    res.status(500).json({ success: false, message: '识别失败: ' + error.message });
  }
});

router.post('/confirm', (req, res) => {
  try {
    const { member_id, medications, drugs, prescription_id } = req.body;
    
    const medList = medications || drugs;
    
    if (!member_id || !medList || !Array.isArray(medList)) {
      return res.status(400).json({ 
        success: false, 
        message: '参数错误：需要 member_id 和 medications/drugs 数组' 
      });
    }
    
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(member_id);
    if (!member) {
      return res.status(404).json({ success: false, message: '成员不存在' });
    }
    
    const addedMedications = [];
    const today = new Date().toISOString().split('T')[0];
    
    for (const med of medList) {
      const result = db.prepare(`
        INSERT INTO medications 
        (member_id, name, generic_name, ingredients, dosage, frequency, 
         times_per_day, specific_times, start_date, end_date, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        member_id,
        med.name,
        med.generic_name || null,
        med.ingredients || null,
        med.dosage || '1片',
        med.frequency || 'daily',
        med.times_per_day || 1,
        med.specific_times || null,
        med.start_date || today,
        med.end_date || null,
        med.notes || ''
      );
      
      addedMedications.push({
        id: result.lastInsertRowid,
        name: med.name
      });
      
      db.prepare(`
        INSERT INTO medication_inventory
        (medication_id, quantity, unit, low_threshold)
        VALUES (?, 30, '片', 7)
      `).run(result.lastInsertRowid);
    }
    
    if (prescription_id) {
      db.prepare(`
        UPDATE prescription_records 
        SET status = 'confirmed' 
        WHERE id = ?
      `).run(prescription_id);
    }
    
    res.json({
      success: true,
      data: {
        added_count: addedMedications.length
      },
      message: `已成功添加 ${addedMedications.length} 种药物`,
      medications: addedMedications
    });
    
  } catch (error) {
    console.error('[处方确认] 错误:', error);
    res.status(500).json({ success: false, message: '确认失败: ' + error.message });
  }
});

router.get('/:memberId', (req, res) => {
  try {
    const { memberId } = req.params;
    
    const prescriptions = db.prepare(`
      SELECT pr.*, m.name as member_name
      FROM prescription_records pr
      JOIN members m ON pr.member_id = m.id
      WHERE pr.member_id = ?
      ORDER BY pr.created_at DESC
      LIMIT 10
    `).all(memberId);
    
    res.json({
      success: true,
      prescriptions: prescriptions.map(p => ({
        ...p,
        extracted_data: p.extracted_data ? JSON.parse(p.extracted_data) : []
      }))
    });
    
  } catch (error) {
    console.error('[处方历史] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/medications/search', (req, res) => {
  try {
    const { keyword } = req.query;
    
    if (!keyword) {
      return res.json({ success: true, medications: [] });
    }
    
    const results = [];
    const lowerKeyword = keyword.toLowerCase();
    
    for (const [name, info] of Object.entries(parser.commonMedications)) {
      if (name.toLowerCase().includes(lowerKeyword) ||
          info.generic_name.toLowerCase().includes(lowerKeyword)) {
        results.push({
          name,
          generic_name: info.generic_name,
          ingredients: info.ingredients
        });
      }
      
      if (results.length >= 10) break;
    }
    
    res.json({ success: true, medications: results });
    
  } catch (error) {
    console.error('[药物搜索] 错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
