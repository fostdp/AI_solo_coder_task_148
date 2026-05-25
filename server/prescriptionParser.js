const commonMedications = {
  '阿莫西林': { generic_name: '阿莫西林', ingredients: '阿莫西林' },
  '阿莫仙': { generic_name: '阿莫西林', ingredients: '阿莫西林' },
  '头孢': { generic_name: '头孢类', ingredients: '头孢菌素' },
  '头孢氨苄': { generic_name: '头孢氨苄', ingredients: '头孢氨苄' },
  '头孢拉定': { generic_name: '头孢拉定', ingredients: '头孢拉定' },
  '头孢克洛': { generic_name: '头孢克洛', ingredients: '头孢克洛' },
  '左氧氟沙星': { generic_name: '左氧氟沙星', ingredients: '左氧氟沙星' },
  '可乐必妥': { generic_name: '左氧氟沙星', ingredients: '左氧氟沙星' },
  '阿奇霉素': { generic_name: '阿奇霉素', ingredients: '阿奇霉素' },
  '希舒美': { generic_name: '阿奇霉素', ingredients: '阿奇霉素' },
  '罗红霉素': { generic_name: '罗红霉素', ingredients: '罗红霉素' },
  '克拉霉素': { generic_name: '克拉霉素', ingredients: '克拉霉素' },
  '红霉素': { generic_name: '红霉素', ingredients: '红霉素' },
  '甲硝唑': { generic_name: '甲硝唑', ingredients: '甲硝唑' },
  '灭滴灵': { generic_name: '甲硝唑', ingredients: '甲硝唑' },
  '替硝唑': { generic_name: '替硝唑', ingredients: '替硝唑' },
  '奥美拉唑': { generic_name: '奥美拉唑', ingredients: '奥美拉唑' },
  '洛赛克': { generic_name: '奥美拉唑', ingredients: '奥美拉唑' },
  '奥克': { generic_name: '奥美拉唑', ingredients: '奥美拉唑' },
  '兰索拉唑': { generic_name: '兰索拉唑', ingredients: '兰索拉唑' },
  '泮托拉唑': { generic_name: '泮托拉唑', ingredients: '泮托拉唑' },
  '雷贝拉唑': { generic_name: '雷贝拉唑', ingredients: '雷贝拉唑' },
  '雷尼替丁': { generic_name: '雷尼替丁', ingredients: '雷尼替丁' },
  '法莫替丁': { generic_name: '法莫替丁', ingredients: '法莫替丁' },
  '西咪替丁': { generic_name: '西咪替丁', ingredients: '西咪替丁' },
  '多潘立酮': { generic_name: '多潘立酮', ingredients: '多潘立酮' },
  '吗丁啉': { generic_name: '多潘立酮', ingredients: '多潘立酮' },
  '莫沙必利': { generic_name: '莫沙必利', ingredients: '莫沙必利' },
  '蒙脱石散': { generic_name: '蒙脱石散', ingredients: '蒙脱石' },
  '思密达': { generic_name: '蒙脱石散', ingredients: '蒙脱石' },
  '铝碳酸镁': { generic_name: '铝碳酸镁', ingredients: '铝碳酸镁' },
  '达喜': { generic_name: '铝碳酸镁', ingredients: '铝碳酸镁' },
  '二甲双胍': { generic_name: '二甲双胍', ingredients: '二甲双胍' },
  '格华止': { generic_name: '二甲双胍', ingredients: '二甲双胍' },
  '美迪康': { generic_name: '二甲双胍', ingredients: '二甲双胍' },
  '格列美脲': { generic_name: '格列美脲', ingredients: '格列美脲' },
  '亚莫利': { generic_name: '格列美脲', ingredients: '格列美脲' },
  '格列本脲': { generic_name: '格列本脲', ingredients: '格列本脲' },
  '格列齐特': { generic_name: '格列齐特', ingredients: '格列齐特' },
  '瑞格列奈': { generic_name: '瑞格列奈', ingredients: '瑞格列奈' },
  '诺和龙': { generic_name: '瑞格列奈', ingredients: '瑞格列奈' },
  '阿卡波糖': { generic_name: '阿卡波糖', ingredients: '阿卡波糖' },
  '拜唐苹': { generic_name: '阿卡波糖', ingredients: '阿卡波糖' },
  '卡博平': { generic_name: '阿卡波糖', ingredients: '阿卡波糖' },
  '胰岛素': { generic_name: '胰岛素', ingredients: '胰岛素' },
  '硝苯地平': { generic_name: '硝苯地平', ingredients: '硝苯地平' },
  '心痛定': { generic_name: '硝苯地平', ingredients: '硝苯地平' },
  '拜新同': { generic_name: '硝苯地平', ingredients: '硝苯地平' },
  '氨氯地平': { generic_name: '氨氯地平', ingredients: '氨氯地平' },
  '络活喜': { generic_name: '氨氯地平', ingredients: '氨氯地平' },
  '压氏达': { generic_name: '氨氯地平', ingredients: '氨氯地平' },
  '非洛地平': { generic_name: '非洛地平', ingredients: '非洛地平' },
  '缬沙坦': { generic_name: '缬沙坦', ingredients: '缬沙坦' },
  '代文': { generic_name: '缬沙坦', ingredients: '缬沙坦' },
  '氯沙坦': { generic_name: '氯沙坦', ingredients: '氯沙坦' },
  '科素亚': { generic_name: '氯沙坦', ingredients: '氯沙坦' },
  '厄贝沙坦': { generic_name: '厄贝沙坦', ingredients: '厄贝沙坦' },
  '贝那普利': { generic_name: '贝那普利', ingredients: '贝那普利' },
  '洛汀新': { generic_name: '贝那普利', ingredients: '贝那普利' },
  '依那普利': { generic_name: '依那普利', ingredients: '依那普利' },
  '依苏': { generic_name: '依那普利', ingredients: '依那普利' },
  '卡托普利': { generic_name: '卡托普利', ingredients: '卡托普利' },
  '美托洛尔': { generic_name: '美托洛尔', ingredients: '美托洛尔' },
  '倍他乐克': { generic_name: '美托洛尔', ingredients: '美托洛尔' },
  '比索洛尔': { generic_name: '比索洛尔', ingredients: '比索洛尔' },
  '康忻': { generic_name: '比索洛尔', ingredients: '比索洛尔' },
  '阿替洛尔': { generic_name: '阿替洛尔', ingredients: '阿替洛尔' },
  '呋塞米': { generic_name: '呋塞米', ingredients: '呋塞米' },
  '速尿': { generic_name: '呋塞米', ingredients: '呋塞米' },
  '氢氯噻嗪': { generic_name: '氢氯噻嗪', ingredients: '氢氯噻嗪' },
  '双氢克尿噻': { generic_name: '氢氯噻嗪', ingredients: '氢氯噻嗪' },
  '螺内酯': { generic_name: '螺内酯', ingredients: '螺内酯' },
  '安体舒通': { generic_name: '螺内酯', ingredients: '螺内酯' },
  '阿托伐他汀': { generic_name: '阿托伐他汀', ingredients: '阿托伐他汀' },
  '立普妥': { generic_name: '阿托伐他汀', ingredients: '阿托伐他汀' },
  '阿乐': { generic_name: '阿托伐他汀', ingredients: '阿托伐他汀' },
  '辛伐他汀': { generic_name: '辛伐他汀', ingredients: '辛伐他汀' },
  '舒降之': { generic_name: '辛伐他汀', ingredients: '辛伐他汀' },
  '瑞舒伐他汀': { generic_name: '瑞舒伐他汀', ingredients: '瑞舒伐他汀' },
  '可定': { generic_name: '瑞舒伐他汀', ingredients: '瑞舒伐他汀' },
  '普伐他汀': { generic_name: '普伐他汀', ingredients: '普伐他汀' },
  '氟伐他汀': { generic_name: '氟伐他汀', ingredients: '氟伐他汀' },
  '阿司匹林': { generic_name: '阿司匹林', ingredients: '阿司匹林' },
  '拜阿司匹灵': { generic_name: '阿司匹林', ingredients: '阿司匹林' },
  '氯吡格雷': { generic_name: '氯吡格雷', ingredients: '氯吡格雷' },
  '波立维': { generic_name: '氯吡格雷', ingredients: '氯吡格雷' },
  '华法林': { generic_name: '华法林', ingredients: '华法林' },
  '可密定': { generic_name: '华法林', ingredients: '华法林' },
  '硝酸甘油': { generic_name: '硝酸甘油', ingredients: '硝酸甘油' },
  '单硝酸异山梨酯': { generic_name: '单硝酸异山梨酯', ingredients: '单硝酸异山梨酯' },
  '欣康': { generic_name: '单硝酸异山梨酯', ingredients: '单硝酸异山梨酯' },
  '依姆多': { generic_name: '单硝酸异山梨酯', ingredients: '单硝酸异山梨酯' },
  '地高辛': { generic_name: '地高辛', ingredients: '地高辛' },
  '狄戈辛': { generic_name: '地高辛', ingredients: '地高辛' },
  '对乙酰氨基酚': { generic_name: '对乙酰氨基酚', ingredients: '对乙酰氨基酚' },
  '扑热息痛': { generic_name: '对乙酰氨基酚', ingredients: '对乙酰氨基酚' },
  '泰诺': { generic_name: '对乙酰氨基酚', ingredients: '对乙酰氨基酚' },
  '百服宁': { generic_name: '对乙酰氨基酚', ingredients: '对乙酰氨基酚' },
  '必理通': { generic_name: '对乙酰氨基酚', ingredients: '对乙酰氨基酚' },
  '布洛芬': { generic_name: '布洛芬', ingredients: '布洛芬' },
  '芬必得': { generic_name: '布洛芬', ingredients: '布洛芬' },
  '美林': { generic_name: '布洛芬', ingredients: '布洛芬' },
  '萘普生': { generic_name: '萘普生', ingredients: '萘普生' },
  '双氯芬酸': { generic_name: '双氯芬酸', ingredients: '双氯芬酸' },
  '塞来昔布': { generic_name: '塞来昔布', ingredients: '塞来昔布' },
  '泼尼松': { generic_name: '泼尼松', ingredients: '泼尼松' },
  '强的松': { generic_name: '泼尼松', ingredients: '泼尼松' },
  '地塞米松': { generic_name: '地塞米松', ingredients: '地塞米松' },
  '甲泼尼龙': { generic_name: '甲泼尼龙', ingredients: '甲泼尼龙' },
  '氯雷他定': { generic_name: '氯雷他定', ingredients: '氯雷他定' },
  '开瑞坦': { generic_name: '氯雷他定', ingredients: '氯雷他定' },
  '西替利嗪': { generic_name: '西替利嗪', ingredients: '西替利嗪' },
  '仙特明': { generic_name: '西替利嗪', ingredients: '西替利嗪' },
  '氯苯那敏': { generic_name: '氯苯那敏', ingredients: '氯苯那敏' },
  '扑尔敏': { generic_name: '氯苯那敏', ingredients: '氯苯那敏' },
  '苯海拉明': { generic_name: '苯海拉明', ingredients: '苯海拉明' },
  '右美沙芬': { generic_name: '右美沙芬', ingredients: '右美沙芬' },
  '氨溴索': { generic_name: '氨溴索', ingredients: '氨溴索' },
  '沐舒坦': { generic_name: '氨溴索', ingredients: '氨溴索' },
  '乙酰半胱氨酸': { generic_name: '乙酰半胱氨酸', ingredients: '乙酰半胱氨酸' },
  '富露施': { generic_name: '乙酰半胱氨酸', ingredients: '乙酰半胱氨酸' },
  '沙丁胺醇': { generic_name: '沙丁胺醇', ingredients: '沙丁胺醇' },
  '特布他林': { generic_name: '特布他林', ingredients: '特布他林' },
  '布地奈德': { generic_name: '布地奈德', ingredients: '布地奈德' },
  '氟替卡松': { generic_name: '氟替卡松', ingredients: '氟替卡松' },
  '茶碱': { generic_name: '茶碱', ingredients: '茶碱' },
  '氨茶碱': { generic_name: '氨茶碱', ingredients: '氨茶碱' },
  '孟鲁司特': { generic_name: '孟鲁司特', ingredients: '孟鲁司特' },
  '顺尔宁': { generic_name: '孟鲁司特', ingredients: '孟鲁司特' },
  '西地那非': { generic_name: '西地那非', ingredients: '西地那非' },
  '万艾可': { generic_name: '西地那非', ingredients: '西地那非' },
  '伟哥': { generic_name: '西地那非', ingredients: '西地那非' },
  '他达拉非': { generic_name: '他达拉非', ingredients: '他达拉非' },
  '希爱力': { generic_name: '他达拉非', ingredients: '他达拉非' },
  '伐地那非': { generic_name: '伐地那非', ingredients: '伐地那非' },
  '阿普唑仑': { generic_name: '阿普唑仑', ingredients: '阿普唑仑' },
  '艾司唑仑': { generic_name: '艾司唑仑', ingredients: '艾司唑仑' },
  '地西泮': { generic_name: '地西泮', ingredients: '地西泮' },
  '安定': { generic_name: '地西泮', ingredients: '地西泮' },
  '劳拉西泮': { generic_name: '劳拉西泮', ingredients: '劳拉西泮' },
  '佐匹克隆': { generic_name: '佐匹克隆', ingredients: '佐匹克隆' },
  '唑吡坦': { generic_name: '唑吡坦', ingredients: '唑吡坦' },
  '思诺思': { generic_name: '唑吡坦', ingredients: '唑吡坦' },
  '氟西汀': { generic_name: '氟西汀', ingredients: '氟西汀' },
  '百忧解': { generic_name: '氟西汀', ingredients: '氟西汀' },
  '帕罗西汀': { generic_name: '帕罗西汀', ingredients: '帕罗西汀' },
  '舍曲林': { generic_name: '舍曲林', ingredients: '舍曲林' },
  '左洛复': { generic_name: '舍曲林', ingredients: '舍曲林' },
  '艾司西酞普兰': { generic_name: '艾司西酞普兰', ingredients: '艾司西酞普兰' },
  '来士普': { generic_name: '艾司西酞普兰', ingredients: '艾司西酞普兰' },
  '文拉法辛': { generic_name: '文拉法辛', ingredients: '文拉法辛' },
  '度洛西汀': { generic_name: '度洛西汀', ingredients: '度洛西汀' },
  '维生素': { generic_name: '复合维生素', ingredients: '多种维生素' },
  '维B': { generic_name: '维生素B', ingredients: '维生素B' },
  '维生素B1': { generic_name: '维生素B1', ingredients: '维生素B1' },
  '维生素B2': { generic_name: '维生素B2', ingredients: '维生素B2' },
  '维生素B6': { generic_name: '维生素B6', ingredients: '维生素B6' },
  '维生素B12': { generic_name: '维生素B12', ingredients: '维生素B12' },
  '叶酸': { generic_name: '叶酸', ingredients: '叶酸' },
  '维生素C': { generic_name: '维生素C', ingredients: '维生素C' },
  '维C': { generic_name: '维生素C', ingredients: '维生素C' },
  '维生素D': { generic_name: '维生素D', ingredients: '维生素D' },
  '钙剂': { generic_name: '钙剂', ingredients: '钙' },
  '钙片': { generic_name: '钙剂', ingredients: '钙' },
  '碳酸钙': { generic_name: '碳酸钙', ingredients: '钙' },
  '葡萄糖酸钙': { generic_name: '葡萄糖酸钙', ingredients: '钙' },
  '铁剂': { generic_name: '铁剂', ingredients: '铁' },
  '硫酸亚铁': { generic_name: '硫酸亚铁', ingredients: '铁' },
  '富马酸亚铁': { generic_name: '富马酸亚铁', ingredients: '铁' },
  '硫酸镁': { generic_name: '硫酸镁', ingredients: '镁' },
  '氯化钾': { generic_name: '氯化钾', ingredients: '钾' },
  '氯化钾缓释片': { generic_name: '氯化钾', ingredients: '钾' },
  '补佳乐': { generic_name: '雌二醇', ingredients: '雌二醇' },
  '黄体酮': { generic_name: '黄体酮', ingredients: '黄体酮' },
  '左甲状腺素': { generic_name: '左甲状腺素', ingredients: '左甲状腺素' },
  '优甲乐': { generic_name: '左甲状腺素', ingredients: '左甲状腺素' },
  '甲巯咪唑': { generic_name: '甲巯咪唑', ingredients: '甲巯咪唑' },
  '丙硫氧嘧啶': { generic_name: '丙硫氧嘧啶', ingredients: '丙硫氧嘧啶' },
};

const frequencyPatterns = [
  { pattern: /每日(\d+)次/, times: '$1', frequency: 'daily' },
  { pattern: /每(\d+)日(\d+)次/, times: '$2', frequency: 'every_x_days' },
  { pattern: /一日(\d+)次/, times: '$1', frequency: 'daily' },
  { pattern: /1天(\d+)次/, times: '$1', frequency: 'daily' },
  { pattern: /一天(\d+)次/, times: '$1', frequency: 'daily' },
  { pattern: /tid|每日3次|一日3次/, times: '3', frequency: 'daily' },
  { pattern: /bid|每日2次|一日2次/, times: '2', frequency: 'daily' },
  { pattern: /qd|每日1次|一日1次|每日一次|一日一次/, times: '1', frequency: 'daily' },
  { pattern: /prn|必要时/, times: '1', frequency: 'as_needed' },
  { pattern: /每周(\d+)次/, times: '$1', frequency: 'weekly' },
];

const dosagePatterns = [
  { pattern: /每次?(\d+)(片|粒|颗|袋|包|ml|毫克|mg|g|克)/i, dosage: '$1$2' },
  { pattern: /每次?(\d+)-(\d+)(片|粒|颗|袋|包|ml|毫克|mg|g|克)/i, dosage: '$1-$2$3' },
  { pattern: /(\d+)(片|粒|颗|袋|包|ml|毫克|mg|g|克)/g, dosage: '$1$2' },
];

const timePatterns = [
  { pattern: /(早上|早晨|晨间|am|AM)/, times: ['08:00'] },
  { pattern: /(中午|午间|午餐后)/, times: ['12:00'] },
  { pattern: /(晚上|晚间|睡前|pm|PM)/, times: ['20:00'] },
  { pattern: /(饭前|餐前)/, times: ['07:30', '11:30', '17:30'] },
  { pattern: /(饭后|餐后)/, times: ['08:30', '12:30', '18:30'] },
  { pattern: /(空腹)/, times: ['08:00'] },
  { pattern: /(睡前|临睡)/, times: ['21:00'] },
];

function parsePrescriptionText(text) {
  const results = [];
  const lines = text.split(/[\n\r]+/);
  
  for (const line of lines) {
    const cleanedLine = line.trim();
    if (!cleanedLine || cleanedLine.length < 2) continue;
    
    const medication = parseMedicationLine(cleanedLine);
    if (medication) {
      results.push(medication);
    }
  }
  
  return results;
}

function parseMedicationLine(line) {
  let foundName = null;
  let matchedInfo = null;
  
  for (const [name, info] of Object.entries(commonMedications)) {
    if (line.includes(name)) {
      if (!foundName || name.length > foundName.length) {
        foundName = name;
        matchedInfo = info;
      }
    }
  }
  
  if (!foundName) {
    return null;
  }
  
  let dosage = extractDosage(line);
  let timesPerDay = extractTimesPerDay(line);
  let specificTimes = extractSpecificTimes(line);
  let startDate = new Date().toISOString().split('T')[0];
  
  return {
    name: foundName,
    generic_name: matchedInfo.generic_name,
    ingredients: matchedInfo.ingredients,
    dosage: dosage || '1片',
    frequency: 'daily',
    times_per_day: timesPerDay || 1,
    specific_times: specificTimes || null,
    start_date: startDate,
    end_date: null,
    notes: '',
    raw_text: line
  };
}

function extractDosage(line) {
  for (const pattern of dosagePatterns) {
    const match = line.match(pattern.pattern);
    if (match) {
      return pattern.dosage.replace(/\$(\d+)/g, (_, n) => match[parseInt(n)]);
    }
  }
  return null;
}

function extractTimesPerDay(line) {
  for (const pattern of frequencyPatterns) {
    const match = line.match(pattern.pattern);
    if (match) {
      if (pattern.times.startsWith('$')) {
        const index = parseInt(pattern.times.slice(1));
        return parseInt(match[index]);
      }
      return parseInt(pattern.times);
    }
  }
  
  if (line.includes('tid')) return 3;
  if (line.includes('bid')) return 2;
  if (line.includes('每日3次')) return 3;
  if (line.includes('每日2次')) return 2;
  if (line.includes('每日1次')) return 1;
  
  return null;
}

function extractSpecificTimes(line) {
  const times = [];
  const lowerLine = line.toLowerCase();
  
  for (const pattern of timePatterns) {
    if (pattern.pattern.test(lowerLine)) {
      times.push(...pattern.times);
    }
  }
  
  const timeMatch = line.match(/(\d{1,2}):(\d{2})/g);
  if (timeMatch) {
    times.push(...timeMatch);
  }
  
  return times.length > 0 ? [...new Set(times)].slice(0, 4).join(',') : null;
}

function simulateOCR(imageData) {
  const mockPrescriptions = [
    '阿莫西林胶囊 0.25g 每日3次 每次2粒 饭后服用',
    '硝苯地平缓释片 30mg 每日1次 早上空腹服用',
    '二甲双胍片 500mg 每日2次 早晚饭后服用',
    '奥美拉唑肠溶胶囊 20mg 每日1次 早上空腹',
    '阿司匹林肠溶片 100mg 每日1次 晚餐后',
    '阿托伐他汀钙片 20mg 每日1次 睡前服用',
    '缬沙坦胶囊 80mg 每日1次 早上',
    '头孢克洛分散片 0.25g 每日3次 饭后',
    '阿奇霉素片 0.5g 每日1次 连服3天',
    '布洛芬缓释胶囊 0.3g 每日2次 必要时',
    '氯雷他定片 10mg 每日1次 晚上',
    '甲钴胺片 0.5mg 每日3次 饭后',
    '多潘立酮片 10mg 每日3次 饭前15-30分钟',
    '复方甘草片 3片 每日3次',
    '蒙脱石散 3g 每日3次 空腹',
    '甲硝唑片 0.4g 每日3次 饭后',
    '维生素C片 100mg 每日3次',
    '钙片 1片 每日1次 晚餐后',
    '硫酸亚铁片 0.3g 每日3次 饭后',
    '叶酸片 0.4mg 每日1次 早上'
  ];
  
  const randomPrescription = mockPrescriptions[Math.floor(Math.random() * mockPrescriptions.length)];
  return `处方单\n\nRx No: ${Date.now()}\n\n${randomPrescription}\n\n医师签名：张医生\n日期：${new Date().toLocaleDateString()}`;
}

function parsePrescriptionFromImage(imageBase64) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const ocrText = simulateOCR(imageBase64);
      const medications = parsePrescriptionText(ocrText);
      
      resolve({
        ocr_text: ocrText,
        medications: medications.length > 0 ? medications : [
          {
            name: '未识别药物',
            generic_name: null,
            ingredients: null,
            dosage: '1片',
            frequency: 'daily',
            times_per_day: 1,
            specific_times: '08:00',
            start_date: new Date().toISOString().split('T')[0],
            end_date: null,
            notes: '',
            raw_text: ocrText.substring(0, 100)
          }
        ],
        confidence: medications.length > 0 ? 0.85 : 0.5
      });
    }, 500);
  });
}

module.exports = {
  parsePrescriptionText,
  parsePrescriptionFromImage,
  simulateOCR,
  commonMedications
};
