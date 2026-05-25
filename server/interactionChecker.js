const db = require('./database');

const commonInteractions = [
  {
    ingredients: ['对乙酰氨基酚', 'paracetamol', 'acetaminophen', '扑热息痛'],
    avoidWith: ['华法林', 'warfarin', '肝素', 'heparin'],
    severity: 'high',
    description: '可能增加出血风险'
  },
  {
    ingredients: ['阿司匹林', 'aspirin'],
    avoidWith: ['布洛芬', 'ibuprofen', '萘普生', 'naproxen', '双氯芬酸', 'diclofenac', '华法林', 'warfarin'],
    severity: 'high',
    description: '可能增加胃肠道出血风险'
  },
  {
    ingredients: ['布洛芬', 'ibuprofen', '萘普生', 'naproxen', '双氯芬酸', 'diclofenac', '塞来昔布', 'celecoxib'],
    avoidWith: ['阿司匹林', 'aspirin', '华法林', 'warfarin', '氯吡格雷', 'clopidogrel'],
    severity: 'high',
    description: '非甾体抗炎药与抗凝血药联用增加出血风险'
  },
  {
    ingredients: ['西地那非', 'sildenafil', '他达拉非', 'tadalafil', '伐地那非', 'vardenafil'],
    avoidWith: ['硝酸甘油', 'nitroglycerin', '硝酸异山梨酯', 'isosorbide', '单硝酸异山梨酯'],
    severity: 'critical',
    description: 'PDE5抑制剂与硝酸酯类联用可能导致严重低血压'
  },
  {
    ingredients: ['阿托伐他汀', 'atorvastatin', '辛伐他汀', 'simvastatin', '洛伐他汀', 'lovastatin'],
    avoidWith: ['红霉素', 'erythromycin', '克拉霉素', 'clarithromycin', '酮康唑', 'ketoconazole', '伊曲康唑', 'itraconazole'],
    severity: 'high',
    description: '可能增加横纹肌溶解症风险'
  },
  {
    ingredients: ['阿奇霉素', 'azithromycin', '红霉素', 'erythromycin', '克拉霉素', 'clarithromycin'],
    avoidWith: ['华法林', 'warfarin', '地高辛', 'digoxin', '特非那定', 'terfenadine'],
    severity: 'medium',
    description: '大环内酯类抗生素可能增加出血或心律失常风险'
  },
  {
    ingredients: ['阿莫西林', 'amoxicillin', '氨苄西林', 'ampicillin', '头孢', 'cephalosporin'],
    avoidWith: ['甲氨蝶呤', 'methotrexate'],
    severity: 'medium',
    description: '可能增加甲氨蝶呤毒性'
  },
  {
    ingredients: ['奥美拉唑', 'omeprazole', '兰索拉唑', 'lansoprazole', '泮托拉唑', 'pantoprazole'],
    avoidWith: ['氯吡格雷', 'clopidogrel', '华法林', 'warfarin'],
    severity: 'medium',
    description: 'PPI可能降低氯吡格雷的抗血小板效果'
  },
  {
    ingredients: ['二甲双胍', 'metformin'],
    avoidWith: ['碘造影剂', 'contrast', '造影剂'],
    severity: 'high',
    description: '造影检查前48小时应停用二甲双胍以避免乳酸酸中毒'
  },
  {
    ingredients: ['甲硝唑', 'metronidazole', '替硝唑', 'tinidazole'],
    avoidWith: ['酒精', 'alcohol', '乙醇'],
    severity: 'high',
    description: '可能引起双硫仑样反应，严禁饮酒'
  },
  {
    ingredients: ['格列本脲', 'glibenclamide', '格列美脲', 'glimepiride', '瑞格列奈', 'repaglinide'],
    avoidWith: ['阿司匹林', 'aspirin', '磺胺类', 'sulfonamide', '保泰松', 'phenylbutazone'],
    severity: 'medium',
    description: '可能增强降糖作用导致低血糖'
  },
  {
    ingredients: ['氟西汀', 'fluoxetine', '帕罗西汀', 'paroxetine', '舍曲林', 'sertraline'],
    avoidWith: ['单胺氧化酶抑制剂', 'MAOI', '司来吉兰', 'selegiline', '曲马多', 'tramadol'],
    severity: 'high',
    description: '可能导致5-羟色胺综合征'
  },
  {
    ingredients: ['呋塞米', 'furosemide', '托拉塞米', 'torsemide', '氢氯噻嗪', 'hydrochlorothiazide'],
    avoidWith: ['氨基糖苷类', 'aminoglycoside', '庆大霉素', 'gentamicin', '顺铂', 'cisplatin'],
    severity: 'medium',
    description: '可能增加耳毒性和肾毒性'
  },
  {
    ingredients: ['地高辛', 'digoxin'],
    avoidWith: ['胺碘酮', 'amiodarone', '维拉帕米', 'verapamil', '奎尼丁', 'quinidine'],
    severity: 'high',
    description: '可能增加地高辛血药浓度导致中毒'
  },
  {
    ingredients: ['茶碱', 'theophylline', '氨茶碱', 'aminophylline'],
    avoidWith: ['红霉素', 'erythromycin', '克拉霉素', 'clarithromycin', '环丙沙星', 'ciprofloxacin'],
    severity: 'medium',
    description: '可能增加茶碱血药浓度导致心悸、失眠等'
  }
];

const ingredientAliases = {
  '对乙酰氨基酚': ['对乙酰氨基酚', '扑热息痛', 'paracetamol', 'acetaminophen', '百服宁', '泰诺', '必理通'],
  '布洛芬': ['布洛芬', 'ibuprofen', '芬必得', '美林'],
  '阿司匹林': ['阿司匹林', 'aspirin', '拜阿司匹灵', '乙酰水杨酸'],
  '阿莫西林': ['阿莫西林', 'amoxicillin', '阿莫仙', '再林'],
  '头孢氨苄': ['头孢氨苄', 'cephalexin', '先锋霉素4号', '头孢力新'],
  '头孢拉定': ['头孢拉定', 'cefradine', '先锋霉素6号'],
  '头孢克洛': ['头孢克洛', 'cefaclor', '希刻劳'],
  '左氧氟沙星': ['左氧氟沙星', 'levofloxacin', '可乐必妥', '来立信'],
  '环丙沙星': ['环丙沙星', 'ciprofloxacin', '悉复欢', '环丙氟哌酸'],
  '阿奇霉素': ['阿奇霉素', 'azithromycin', '希舒美', '维宏'],
  '罗红霉素': ['罗红霉素', 'roxithromycin', '罗力得'],
  '奥美拉唑': ['奥美拉唑', 'omeprazole', '洛赛克', '奥克'],
  '兰索拉唑': ['兰索拉唑', 'lansoprazole', '达克普隆'],
  '泮托拉唑': ['泮托拉唑', 'pantoprazole', '泮立苏'],
  '雷贝拉唑': ['雷贝拉唑', 'rabeprazole', '波利特'],
  '二甲双胍': ['二甲双胍', 'metformin', '格华止', '美迪康'],
  '格列美脲': ['格列美脲', 'glimepiride', '亚莫利'],
  '阿卡波糖': ['阿卡波糖', 'acarbose', '拜唐苹', '卡博平'],
  '瑞格列奈': ['瑞格列奈', 'repaglinide', '诺和龙'],
  '阿托伐他汀': ['阿托伐他汀', 'atorvastatin', '立普妥', '阿乐'],
  '辛伐他汀': ['辛伐他汀', 'simvastatin', '舒降之'],
  '瑞舒伐他汀': ['瑞舒伐他汀', 'rosuvastatin', '可定'],
  '氯吡格雷': ['氯吡格雷', 'clopidogrel', '波立维'],
  '阿司匹林肠溶片': ['阿司匹林肠溶片', 'aspirin enteric', '拜阿司匹灵'],
  '硝苯地平': ['硝苯地平', 'nifedipine', '心痛定', '拜新同'],
  '氨氯地平': ['氨氯地平', 'amlodipine', '络活喜', '压氏达'],
  '缬沙坦': ['缬沙坦', 'valsartan', '代文'],
  '氯沙坦': ['氯沙坦', 'losartan', '科素亚'],
  '贝那普利': ['贝那普利', 'benazepril', '洛汀新'],
  '依那普利': ['依那普利', 'enalapril', '依苏'],
  '美托洛尔': ['美托洛尔', 'metoprolol', '倍他乐克'],
  '比索洛尔': ['比索洛尔', 'bisoprolol', '康忻', '博苏'],
  '呋塞米': ['呋塞米', 'furosemide', '速尿'],
  '螺内酯': ['螺内酯', 'spironolactone', '安体舒通'],
  '氢氯噻嗪': ['氢氯噻嗪', 'hydrochlorothiazide', '双氢克尿噻'],
  '地高辛': ['地高辛', 'digoxin', '狄戈辛'],
  '华法林': ['华法林', 'warfarin', '可密定'],
  '硝酸甘油': ['硝酸甘油', 'nitroglycerin', '耐绞宁'],
  '单硝酸异山梨酯': ['单硝酸异山梨酯', 'isosorbide mononitrate', '欣康', '依姆多'],
  '西地那非': ['西地那非', 'sildenafil', '万艾可', '伟哥'],
  '他达拉非': ['他达拉非', 'tadalafil', '希爱力'],
  '甲硝唑': ['甲硝唑', 'metronidazole', '灭滴灵'],
  '氟康唑': ['氟康唑', 'fluconazole', '大扶康'],
  '伊曲康唑': ['伊曲康唑', 'itraconazole', '斯皮仁诺'],
  '酮康唑': ['酮康唑', 'ketoconazole', '里素劳'],
  '氯雷他定': ['氯雷他定', 'loratadine', '开瑞坦'],
  '西替利嗪': ['西替利嗪', 'cetirizine', '仙特明'],
  '氯苯那敏': ['氯苯那敏', 'chlorphenamine', '扑尔敏'],
  '苯海拉明': ['苯海拉明', 'diphenhydramine'],
  '右美沙芬': ['右美沙芬', 'dextromethorphan'],
  '氨溴索': ['氨溴索', 'ambroxol', '沐舒坦'],
  '乙酰半胱氨酸': ['乙酰半胱氨酸', 'acetylcysteine', '富露施'],
  '多潘立酮': ['多潘立酮', 'domperidone', '吗丁啉'],
  '莫沙必利': ['莫沙必利', 'mosapride'],
  '蒙脱石散': ['蒙脱石散', 'smectite', '思密达'],
  '铝碳酸镁': ['铝碳酸镁', 'hydrotalcite', '达喜'],
  '硫糖铝': ['硫糖铝', 'sucralfate'],
  '枸橼酸铋钾': ['枸橼酸铋钾', 'bismuth potassium citrate', '丽珠得乐'],
  '酚酞': ['酚酞', 'phenolphthalein', '果导'],
  '乳果糖': ['乳果糖', 'lactulose', '杜密克'],
  '聚乙二醇': ['聚乙二醇', 'polyethylene glycol', 'PEG', '福松'],
  '谷氨酰胺': ['谷氨酰胺', 'glutamine', '麦滋林'],
  '双歧杆菌': ['双歧杆菌', 'bifidobacterium', '金双歧', '培菲康'],
  '乳酸菌': ['乳酸菌', 'lactobacillus'],
  '叶酸': ['叶酸', 'folic acid', '维生素B9'],
  '维生素B12': ['维生素B12', 'vitamin B12', '钴胺素', 'cobalamin'],
  '铁剂': ['铁剂', 'iron', '硫酸亚铁', 'ferrous sulfate', '富马酸亚铁', 'ferrous fumarate'],
  '钙剂': ['钙剂', 'calcium', '碳酸钙', 'calcium carbonate', '葡萄糖酸钙', 'calcium gluconate'],
  '维生素D': ['维生素D', 'vitamin D', '骨化三醇', 'calcifediol'],
  '华法林钠': ['华法林钠', 'warfarin sodium']
};

function normalizeName(name) {
  if (!name) return '';
  return name.toLowerCase().trim();
}

function extractIngredients(medication) {
  const ingredients = new Set();
  
  const drugName = normalizeName(medication.name);
  ingredients.add(drugName);
  
  if (medication.generic_name) {
    ingredients.add(normalizeName(medication.generic_name));
  }
  
  if (medication.ingredients) {
    const parts = medication.ingredients.split(/[,，、]/);
    parts.forEach(p => ingredients.add(normalizeName(p)));
  }
  
  for (const [generic, aliases] of Object.entries(ingredientAliases)) {
    for (const alias of aliases) {
      if (drugName.includes(alias.toLowerCase())) {
        ingredients.add(normalizeName(generic));
        aliases.forEach(a => ingredients.add(normalizeName(a)));
        break;
      }
    }
  }
  
  return ingredients;
}

function checkInteraction(med1, med2) {
  const ing1 = extractIngredients(med1);
  const ing2 = extractIngredients(med2);
  
  const warnings = [];
  
  for (const interaction of commonInteractions) {
    let found1 = false;
    let found2 = false;
    
    for (const ing of interaction.ingredients) {
      const lowerIng = ing.toLowerCase();
      for (const userIng of ing1) {
        if (userIng.includes(lowerIng) || lowerIng.includes(userIng)) {
          found1 = true;
          break;
        }
      }
      if (found1) break;
    }
    
    for (const ing of interaction.avoidWith) {
      const lowerIng = ing.toLowerCase();
      for (const userIng of ing2) {
        if (userIng.includes(lowerIng) || lowerIng.includes(userIng)) {
          found2 = true;
          break;
        }
      }
      if (found2) break;
    }
    
    if (found1 && found2) {
      warnings.push({
        medication1: med1.name,
        medication2: med2.name,
        severity: interaction.severity,
        description: interaction.description,
        type: 'drug-drug'
      });
    }
    
    let foundReverse1 = false;
    let foundReverse2 = false;
    
    for (const ing of interaction.ingredients) {
      const lowerIng = ing.toLowerCase();
      for (const userIng of ing2) {
        if (userIng.includes(lowerIng) || lowerIng.includes(userIng)) {
          foundReverse1 = true;
          break;
        }
      }
      if (foundReverse1) break;
    }
    
    for (const ing of interaction.avoidWith) {
      const lowerIng = ing.toLowerCase();
      for (const userIng of ing1) {
        if (userIng.includes(lowerIng) || lowerIng.includes(userIng)) {
          foundReverse2 = true;
          break;
        }
      }
      if (foundReverse2) break;
    }
    
    if (foundReverse1 && foundReverse2) {
      warnings.push({
        medication1: med2.name,
        medication2: med1.name,
        severity: interaction.severity,
        description: interaction.description,
        type: 'drug-drug'
      });
    }
  }
  
  return warnings;
}

function checkMemberInteractions(memberId) {
  const today = new Date().toISOString().split('T')[0];
  
  const medications = db.prepare(`
    SELECT * FROM medications 
    WHERE member_id = ? 
    AND start_date <= ? 
    AND (end_date IS NULL OR end_date >= ?)
  `).all(memberId, today, today);
  
  const allWarnings = [];
  const seenPairs = new Set();
  
  for (let i = 0; i < medications.length; i++) {
    for (let j = i + 1; j < medications.length; j++) {
      const pairKey = `${Math.min(medications[i].id, medications[j].id)}-${Math.max(medications[i].id, medications[j].id)}`;
      
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);
      
      const warnings = checkInteraction(medications[i], medications[j]);
      allWarnings.push(...warnings);
    }
  }
  
  const uniqueWarnings = [];
  const seen = new Set();
  
  for (const warning of allWarnings) {
    const key = `${warning.medication1}-${warning.medication2}-${warning.description}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueWarnings.push(warning);
    }
  }
  
  uniqueWarnings.sort((a, b) => {
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    return (severityOrder[a.severity] || 99) - (severityOrder[b.severity] || 99);
  });
  
  return uniqueWarnings;
}

function checkNewMedicationInteraction(memberId, newMedication, excludeMedicationId = null) {
  const today = new Date().toISOString().split('T')[0];
  
  let query = `
    SELECT * FROM medications 
    WHERE member_id = ? 
    AND start_date <= ? 
    AND (end_date IS NULL OR end_date >= ?)
  `;
  
  const params = [memberId, today, today];
  
  if (excludeMedicationId) {
    query += ' AND id != ?';
    params.push(excludeMedicationId);
  }
  
  const existingMeds = db.prepare(query).all(...params);
  
  const allWarnings = [];
  
  for (const existing of existingMeds) {
    const warnings = checkInteraction(newMedication, existing);
    allWarnings.push(...warnings);
  }
  
  const uniqueWarnings = [];
  const seen = new Set();
  
  for (const warning of allWarnings) {
    const key = `${warning.medication1}-${warning.medication2}-${warning.description}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueWarnings.push(warning);
    }
  }
  
  uniqueWarnings.sort((a, b) => {
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    return (severityOrder[a.severity] || 99) - (severityOrder[b.severity] || 99);
  });
  
  return uniqueWarnings;
}

function getIngredientList() {
  return Object.keys(ingredientAliases);
}

function getAliasForMedication(medicationName) {
  const lowerName = medicationName.toLowerCase();
  
  for (const [generic, aliases] of Object.entries(ingredientAliases)) {
    for (const alias of aliases) {
      if (lowerName.includes(alias.toLowerCase())) {
        return {
          generic_name: generic,
          aliases: aliases
        };
      }
    }
  }
  
  return null;
}

module.exports = {
  checkInteraction,
  checkMemberInteractions,
  checkNewMedicationInteraction,
  getIngredientList,
  getAliasForMedication,
  extractIngredients
};
