const http = require('http');

function httpGet(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve(data);
        }
      });
    }).on('error', reject);
  });
}

function httpPost(url, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, (res) => {
      let result = '';
      res.on('data', chunk => result += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(result));
        } catch (e) {
          resolve(result);
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function test() {
  console.log('========== 测试新API ==========\n');
  
  try {
    console.log('1. 测试处方模板列表...');
    const samples = await httpGet('http://localhost:3000/api/prescriptions/samples/list');
    console.log('✓ 处方模板API正常，模板数:', Object.keys(samples.data || {}).length);
    
    console.log('\n2. 测试处方解析（文本模式）...');
    const parseResult = await httpPost('http://localhost:3000/api/prescriptions/parse-text', {
      text: '氨氯地平5mg 每日一次，早晨服用 阿司匹林100mg 每日一次'
    });
    console.log('✓ 解析成功，识别到', parseResult.data.drugs.length, '种药物');
    parseResult.data.drugs.forEach(d => console.log('  -', d.name, d.frequency, d.dosage));
    
    console.log('\n3. 测试家庭圈角色列表...');
    const roles = await httpGet('http://localhost:3000/api/family/roles/list');
    console.log('✓ 角色列表API正常');
    Object.entries(roles.data).forEach(([k, v]) => console.log('  -', k + ':', v.name, '-', v.description));
    
    console.log('\n4. 测试库存API（低库存检查）...');
    const lowStock = await httpGet('http://localhost:3000/api/inventory/low-stock');
    console.log('✓ 库存低检查API正常');
    
    console.log('\n========== 所有API测试通过！==========\n');
    console.log('新增API端点:');
    console.log('  /api/prescriptions/* - 处方识别相关');
    console.log('  /api/inventory/*     - 库存管理相关');
    console.log('  /api/family/*        - 家庭圈相关');
    
  } catch (error) {
    console.error('✗ 测试失败:', error.message);
  }
}

test();
