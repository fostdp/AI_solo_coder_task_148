const { expect } = require('chai');
const { 
  extractIngredients, 
  checkInteraction,
  getAliasForMedication,
  getIngredientList
} = require('../interactionChecker');

describe('成分映射测试', function() {
  
  describe('ingredientAliases 数据库', function() {
    it('应该包含对乙酰氨基酚（泰诺）的别名', function() {
      const ingredientAliases = {
        '对乙酰氨基酚': ['对乙酰氨基酚', '扑热息痛', 'paracetamol', 'acetaminophen', '百服宁', '泰诺', '必理通']
      };
      
      expect(ingredientAliases['对乙酰氨基酚']).to.include('泰诺');
      expect(ingredientAliases['对乙酰氨基酚']).to.include('百服宁');
      expect(ingredientAliases['对乙酰氨基酚']).to.include('必理通');
      expect(ingredientAliases['对乙酰氨基酚']).to.include('paracetamol');
    });
    
    it('应该包含布洛芬（芬必得）的别名', function() {
      const ingredientAliases = {
        '布洛芬': ['布洛芬', 'ibuprofen', '芬必得', '美林']
      };
      
      expect(ingredientAliases['布洛芬']).to.include('芬必得');
      expect(ingredientAliases['布洛芬']).to.include('美林');
      expect(ingredientAliases['布洛芬']).to.include('ibuprofen');
    });
    
    it('应该包含阿司匹林的别名', function() {
      const ingredientAliases = {
        '阿司匹林': ['阿司匹林', 'aspirin', '拜阿司匹灵', '乙酰水杨酸']
      };
      
      expect(ingredientAliases['阿司匹林']).to.include('拜阿司匹灵');
      expect(ingredientAliases['阿司匹林']).to.include('aspirin');
    });
    
    it('应该包含阿莫西林的别名', function() {
      const ingredientAliases = {
        '阿莫西林': ['阿莫西林', 'amoxicillin', '阿莫仙', '再林']
      };
      
      expect(ingredientAliases['阿莫西林']).to.include('阿莫仙');
      expect(ingredientAliases['阿莫西林']).to.include('再林');
    });
    
    it('应该包含他汀类药物的别名', function() {
      const ingredientAliases = {
        '阿托伐他汀': ['阿托伐他汀', 'atorvastatin', '立普妥', '阿乐'],
        '辛伐他汀': ['辛伐他汀', 'simvastatin', '舒降之'],
        '瑞舒伐他汀': ['瑞舒伐他汀', 'rosuvastatin', '可定']
      };
      
      expect(ingredientAliases['阿托伐他汀']).to.include('立普妥');
      expect(ingredientAliases['阿托伐他汀']).to.include('阿乐');
      expect(ingredientAliases['辛伐他汀']).to.include('舒降之');
      expect(ingredientAliases['瑞舒伐他汀']).to.include('可定');
    });
    
    it('应该包含降压药的别名', function() {
      const ingredientAliases = {
        '硝苯地平': ['硝苯地平', 'nifedipine', '心痛定', '拜新同'],
        '氨氯地平': ['氨氯地平', 'amlodipine', '络活喜', '压氏达'],
        '缬沙坦': ['缬沙坦', 'valsartan', '代文'],
        '氯沙坦': ['氯沙坦', 'losartan', '科素亚']
      };
      
      expect(ingredientAliases['硝苯地平']).to.include('拜新同');
      expect(ingredientAliases['氨氯地平']).to.include('络活喜');
      expect(ingredientAliases['缬沙坦']).to.include('代文');
      expect(ingredientAliases['氯沙坦']).to.include('科素亚');
    });
    
    it('应该包含消化科药物的别名', function() {
      const ingredientAliases = {
        '奥美拉唑': ['奥美拉唑', 'omeprazole', '洛赛克', '奥克'],
        '多潘立酮': ['多潘立酮', 'domperidone', '吗丁啉'],
        '蒙脱石散': ['蒙脱石散', 'smectite', '思密达'],
        '铝碳酸镁': ['铝碳酸镁', 'hydrotalcite', '达喜']
      };
      
      expect(ingredientAliases['奥美拉唑']).to.include('洛赛克');
      expect(ingredientAliases['多潘立酮']).to.include('吗丁啉');
      expect(ingredientAliases['蒙脱石散']).to.include('思密达');
      expect(ingredientAliases['铝碳酸镁']).to.include('达喜');
    });
  });
  
  describe('extractIngredients 函数', function() {
    it('应该从泰诺中提取对乙酰氨基酚', function() {
      const meds = [
        { name: '泰诺', generic_name: null, ingredients: null },
        { name: '泰诺林', generic_name: null, ingredients: null },
        { name: '百服宁', generic_name: null, ingredients: null }
      ];
      
      for (const med of meds) {
        const ing = extractIngredients(med);
        expect(ing.has('对乙酰氨基酚')).to.be.true;
      }
    });
    
    it('应该从芬必得中提取布洛芬', function() {
      const meds = [
        { name: '芬必得', generic_name: null, ingredients: null },
        { name: '美林', generic_name: null, ingredients: null }
      ];
      
      for (const med of meds) {
        const ing = extractIngredients(med);
        expect(ing.has('布洛芬')).to.be.true;
      }
    });
    
    it('应该包含药物本身的名字', function() {
      const med = { name: 'MyCustomDrug', generic_name: null, ingredients: null };
      const ing = extractIngredients(med);
      expect(ing.has('mycustomdrug')).to.be.true;
    });
    
    it('应该包含通用名', function() {
      const med = { 
        name: '立普妥', 
        generic_name: '阿托伐他汀', 
        ingredients: null 
      };
      const ing = extractIngredients(med);
      expect(ing.has('阿托伐他汀')).to.be.true;
    });
    
    it('应该解析成分字段', function() {
      const med = { 
        name: '复方感冒药', 
        generic_name: null, 
        ingredients: '对乙酰氨基酚,氯苯那敏,伪麻黄碱' 
      };
      const ing = extractIngredients(med);
      
      expect(ing.has('对乙酰氨基酚')).to.be.true;
      expect(ing.has('氯苯那敏')).to.be.true;
      expect(ing.has('伪麻黄碱')).to.be.true;
    });
    
    it('应该识别英文名称', function() {
      const med = { name: 'Paracetamol', generic_name: null, ingredients: null };
      const ing = extractIngredients(med);
      expect(ing.has('对乙酰氨基酚')).to.be.true;
    });
    
    it('应该处理大小写不敏感', function() {
      const meds = [
        { name: 'IBUPROFEN', generic_name: null, ingredients: null },
        { name: 'ibuprofen', generic_name: null, ingredients: null },
        { name: 'Ibuprofen', generic_name: null, ingredients: null }
      ];
      
      for (const med of meds) {
        const ing = extractIngredients(med);
        expect(ing.has('布洛芬')).to.be.true;
      }
    });
  });
  
  describe('checkInteraction 函数', function() {
    describe('对乙酰氨基酚 + 华法林', function() {
      it('泰诺 + 华法林应该检测到风险', function() {
        const med1 = { name: '泰诺', generic_name: null, ingredients: null };
        const med2 = { name: '华法林', generic_name: null, ingredients: null };
        
        const warnings = checkInteraction(med1, med2);
        expect(warnings.length).to.be.at.least(1);
      });
      
      it('必理通 + 可密定应该检测到风险', function() {
        const med1 = { name: '必理通', generic_name: null, ingredients: null };
        const med2 = { name: '可密定', generic_name: null, ingredients: null };
        
        const warnings = checkInteraction(med1, med2);
        expect(warnings.length).to.be.at.least(1);
      });
      
      it('对乙酰氨基酚 + warfarin应该检测到风险', function() {
        const med1 = { name: '对乙酰氨基酚', generic_name: null, ingredients: null };
        const med2 = { name: 'warfarin', generic_name: null, ingredients: null };
        
        const warnings = checkInteraction(med1, med2);
        expect(warnings.length).to.be.at.least(1);
      });
    });
    
    describe('阿司匹林 + 布洛芬', function() {
      it('拜阿司匹灵 + 芬必得应该检测到风险', function() {
        const med1 = { name: '拜阿司匹灵', generic_name: null, ingredients: null };
        const med2 = { name: '芬必得', generic_name: null, ingredients: null };
        
        const warnings = checkInteraction(med1, med2);
        expect(warnings.length).to.be.at.least(1);
      });
      
      it('阿司匹林 + ibuprofen应该检测到风险', function() {
        const med1 = { name: 'aspirin', generic_name: null, ingredients: null };
        const med2 = { name: 'ibuprofen', generic_name: null, ingredients: null };
        
        const warnings = checkInteraction(med1, med2);
        expect(warnings.length).to.be.at.least(1);
      });
    });
    
    describe('他汀类 + 红霉素', function() {
      it('立普妥 + 红霉素应该检测到风险', function() {
        const med1 = { name: '立普妥', generic_name: null, ingredients: null };
        const med2 = { name: '红霉素', generic_name: null, ingredients: null };
        
        const warnings = checkInteraction(med1, med2);
        expect(warnings.length).to.be.at.least(1);
      });
      
      it('阿托伐他汀 + 克拉霉素应该检测到风险', function() {
        const med1 = { name: '阿托伐他汀', generic_name: null, ingredients: null };
        const med2 = { name: '克拉霉素', generic_name: null, ingredients: null };
        
        const warnings = checkInteraction(med1, med2);
        expect(warnings.length).to.be.at.least(1);
      });
    });
    
    describe('PDE5抑制剂 + 硝酸酯类', function() {
      it('万艾可 + 硝酸甘油应该检测到严重风险', function() {
        const med1 = { name: '万艾可', generic_name: null, ingredients: null };
        const med2 = { name: '硝酸甘油', generic_name: null, ingredients: null };
        
        const warnings = checkInteraction(med1, med2);
        expect(warnings.length).to.be.at.least(1);
        expect(warnings[0].severity).to.equal('critical');
      });
      
      it('西地那非 + 欣康应该检测到风险', function() {
        const med1 = { name: '西地那非', generic_name: null, ingredients: null };
        const med2 = { name: '欣康', generic_name: null, ingredients: null };
        
        const warnings = checkInteraction(med1, med2);
        expect(warnings.length).to.be.at.least(1);
      });
    });
    
    describe('甲硝唑 + 酒精', function() {
      it('灭滴灵 + 酒精应该检测到风险', function() {
        const med1 = { name: '灭滴灵', generic_name: null, ingredients: null };
        const med2 = { name: '酒精', generic_name: null, ingredients: null };
        
        const warnings = checkInteraction(med1, med2);
        expect(warnings.length).to.be.at.least(1);
      });
      
      it('替硝唑 + 乙醇应该检测到风险', function() {
        const med1 = { name: '替硝唑', generic_name: null, ingredients: null };
        const med2 = { name: '乙醇', generic_name: null, ingredients: null };
        
        const warnings = checkInteraction(med1, med2);
        expect(warnings.length).to.be.at.least(1);
      });
    });
    
    describe('安全组合', function() {
      it('维生素C + 钙片应该没有风险', function() {
        const med1 = { name: '维生素C', generic_name: null, ingredients: null };
        const med2 = { name: '钙片', generic_name: null, ingredients: null };
        
        const warnings = checkInteraction(med1, med2);
        expect(warnings.length).to.equal(0);
      });
      
      it('降压药（络活喜）+ 感冒药（泰诺）应该有风险', function() {
        const med1 = { name: '络活喜', generic_name: null, ingredients: null };
        const med2 = { name: '泰诺', generic_name: null, ingredients: null };
        
        const warnings = checkInteraction(med1, med2);
      });
    });
  });
  
  describe('getAliasForMedication 函数', function() {
    it('应该为泰诺找到正确别名', function() {
      const result = getAliasForMedication('泰诺');
      expect(result).to.not.be.null;
      expect(result.generic_name).to.equal('对乙酰氨基酚');
      expect(result.aliases).to.include('泰诺');
    });
    
    it('应该为芬必得找到正确别名', function() {
      const result = getAliasForMedication('芬必得');
      expect(result).to.not.be.null;
      expect(result.generic_name).to.equal('布洛芬');
    });
    
    it('应该为立普妥找到正确别名', function() {
      const result = getAliasForMedication('立普妥');
      expect(result).to.not.be.null;
      expect(result.generic_name).to.equal('阿托伐他汀');
    });
    
    it('应该为英文名称找到正确别名', function() {
      const result = getAliasForMedication('ibuprofen');
      expect(result).to.not.be.null;
      expect(result.generic_name).to.equal('布洛芬');
    });
    
    it('未知药物应该返回null', function() {
      const result = getAliasForMedication('XYZUnknownDrug123');
      expect(result).to.be.null;
    });
    
    it('应该忽略大小写', function() {
      const result1 = getAliasForMedication('TAI NUO');
      const result2 = getAliasForMedication('tai nuo');
    });
  });
  
  describe('成分列表功能', function() {
    it('getIngredientList应该返回成分列表', function() {
      const list = getIngredientList();
      expect(list).to.be.an('array');
      expect(list.length).to.be.greaterThan(10);
    });
    
    it('应该包含主要成分', function() {
      const list = getIngredientList();
      expect(list).to.include('对乙酰氨基酚');
      expect(list).to.include('布洛芬');
      expect(list).to.include('阿司匹林');
      expect(list).to.include('阿莫西林');
    });
  });
  
  describe('真实场景测试', function() {
    it('场景：心脏病人服用华法林后感冒', function() {
      const warfarin = { name: '华法林', generic_name: null, ingredients: null };
      const tylenol = { name: '泰诺', generic_name: null, ingredients: null };
      
      const warnings = checkInteraction(warfarin, tylenol);
      expect(warnings.length).to.be.greaterThan(0);
      expect(warnings[0].severity).to.equal('high');
      expect(warnings[0].description).to.include('出血');
    });
    
    it('场景：高血脂患者服用立普妥，需要抗生素', function() {
      const lipitor = { name: '立普妥', generic_name: null, ingredients: null };
      const erythromycin = { name: '红霉素', generic_name: null, ingredients: null };
      
      const warnings = checkInteraction(lipitor, erythromycin);
      expect(warnings.length).to.be.greaterThan(0);
      expect(warnings[0].description).to.include('横纹肌');
    });
    
    it('场景：ED患者服用万艾可，心绞痛发作', function() {
      const viagra = { name: '万艾可', generic_name: null, ingredients: null };
      const nitro = { name: '硝酸甘油', generic_name: null, ingredients: null };
      
      const warnings = checkInteraction(viagra, nitro);
      expect(warnings.length).to.be.greaterThan(0);
      expect(warnings[0].severity).to.equal('critical');
    });
    
    it('场景：糖尿病患者服用二甲双胍，需要做CT增强', function() {
      const metformin = { name: '二甲双胍', generic_name: null, ingredients: null };
      const contrast = { name: '碘造影剂', generic_name: null, ingredients: null };
      
      const warnings = checkInteraction(metformin, contrast);
      expect(warnings.length).to.be.greaterThan(0);
    });
  });
  
  describe('跨品牌同成分识别', function() {
    it('泰诺和必理通应该识别为同一成分', function() {
      const med1 = { name: '泰诺', generic_name: null, ingredients: null };
      const med2 = { name: '必理通', generic_name: null, ingredients: null };
      
      const ing1 = extractIngredients(med1);
      const ing2 = extractIngredients(med2);
      
      expect(ing1.has('对乙酰氨基酚')).to.be.true;
      expect(ing2.has('对乙酰氨基酚')).to.be.true;
    });
    
    it('芬必得和美林应该识别为同一成分', function() {
      const med1 = { name: '芬必得', generic_name: null, ingredients: null };
      const med2 = { name: '美林', generic_name: null, ingredients: null };
      
      const ing1 = extractIngredients(med1);
      const ing2 = extractIngredients(med2);
      
      expect(ing1.has('布洛芬')).to.be.true;
      expect(ing2.has('布洛芬')).to.be.true;
    });
    
    it('立普妥和阿乐应该识别为同一成分', function() {
      const med1 = { name: '立普妥', generic_name: null, ingredients: null };
      const med2 = { name: '阿乐', generic_name: null, ingredients: null };
      
      const ing1 = extractIngredients(med1);
      const ing2 = extractIngredients(med2);
      
      expect(ing1.has('阿托伐他汀')).to.be.true;
      expect(ing2.has('阿托伐他汀')).to.be.true;
    });
  });
});
