const API_BASE = '';

let members = [];
let medications = [];
let currentReminder = null;
let pendingMedicationData = null;

async function fetchAPI(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}/api${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  
  return response.json();
}

async function loadMembers() {
  try {
    members = await fetchAPI('/members');
    renderMemberList();
    updateMemberSelects();
  } catch (err) {
    console.error('加载成员失败:', err);
  }
}

async function loadMedications() {
  try {
    medications = await fetchAPI('/medications');
    renderMedicationList();
  } catch (err) {
    console.error('加载药物失败:', err);
  }
}

async function loadTodayRecords() {
  try {
    const records = await fetchAPI('/records/today');
    renderTodayList(records);
  } catch (err) {
    console.error('加载今日用药失败:', err);
  }
}

async function loadStats() {
  try {
    const stats = await fetchAPI('/records/stats');
    document.getElementById('statTotal').textContent = stats.total || 0;
    document.getElementById('statTaken').textContent = stats.taken || 0;
    document.getElementById('statPending').textContent = stats.pending || 0;
    document.getElementById('statMissed').textContent = stats.missed || 0;
  } catch (err) {
    console.error('加载统计失败:', err);
  }
}

function renderMemberList() {
  const list = document.getElementById('memberList');
  
  if (members.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="icon">👨‍👩‍👧‍👦</div><p>暂无家庭成员，请先添加</p></div>`;
    return;
  }
  
  list.innerHTML = members.map(member => `
    <li>
      <div class="list-item-info">
        <div class="list-item-name">${member.name}</div>
        <div class="list-item-detail">${member.relationship || '未设置关系'} | ${member.timezone || '默认时区'}</div>
      </div>
      <div class="list-item-actions">
        <button class="btn btn-danger" onclick="deleteMember(${member.id})">删除</button>
      </div>
    </li>
  `).join('');
}

function updateMemberSelects() {
  const select = document.getElementById('medMemberId');
  select.innerHTML = members.map(member => 
    `<option value="${member.id}">${member.name}${member.relationship ? ` (${member.relationship})` : ''}</option>`
  ).join('');
}

function renderMedicationList() {
  const list = document.getElementById('medicationList');
  
  if (medications.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="icon">💊</div><p>暂无药物，请先添加</p></div>`;
    return;
  }
  
  list.innerHTML = medications.map(med => `
    <li>
      <div class="list-item-info">
        <div class="list-item-name">${med.name}${med.generic_name ? ` (${med.generic_name})` : ''}</div>
        <div class="list-item-detail">${med.member_name} | ${med.dosage} | ${med.times_per_day}次/日</div>
      </div>
      <div class="list-item-actions">
        <button class="btn btn-danger" onclick="deleteMedication(${med.id})">删除</button>
      </div>
    </li>
  `).join('');
}

function renderTodayList(records) {
  const list = document.getElementById('todayList');
  
  if (records.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="icon">✅</div><p>今日暂无用药计划</p></div>`;
    return;
  }
  
  list.innerHTML = records.map(record => {
    const time = new Date(record.scheduled_time);
    const timeStr = time.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    
    let statusText = '';
    let statusClass = record.status;
    
    switch (record.status) {
      case 'pending': statusText = '待服用'; break;
      case 'taken': statusText = '已服用'; break;
      case 'missed': statusText = '已漏服'; break;
    }
    
    const actions = record.status === 'pending' ? `
      <div class="timeline-actions">
        <button class="btn btn-success" onclick="confirmTaken(${record.id})">✅ 已服用</button>
      </div>
    ` : '';
    
    return `
      <div class="timeline-item ${record.status}">
        <div class="timeline-header">
          <div class="timeline-time">⏰ ${timeStr}</div>
          <div class="timeline-status ${statusClass}">${statusText}</div>
        </div>
        <div class="timeline-content">
          <h4>👤 ${record.member_name}</h4>
          <p>💊 ${record.medication_name} - ${record.dosage}</p>
          ${record.taken_time ? `<p class="list-item-detail">确认时间: ${new Date(record.taken_time).toLocaleTimeString('zh-CN')}</p>` : ''}
        </div>
        ${actions}
      </div>
    `;
  }).join('');
}

async function addMember(e) {
  e.preventDefault();
  
  const name = document.getElementById('memberName').value;
  const relationship = document.getElementById('memberRelationship').value;
  const timezone = document.getElementById('memberTimezone').value;
  
  try {
    await fetchAPI('/members', {
      method: 'POST',
      body: JSON.stringify({ name, relationship, timezone })
    });
    
    document.getElementById('memberForm').reset();
    await loadMembers();
  } catch (err) {
    alert('添加失败: ' + err.message);
  }
}

async function deleteMember(id) {
  if (!confirm('确定要删除该成员吗？相关药物也会受到影响。')) return;
  
  try {
    await fetchAPI(`/members/${id}`, { method: 'DELETE' });
    await loadMembers();
    await loadMedications();
  } catch (err) {
    alert('删除失败: ' + err.message);
  }
}

function showInteractionWarning(warnings) {
  const panel = document.getElementById('interactionWarning');
  const content = document.getElementById('interactionWarningContent');
  
  content.innerHTML = warnings.map(warning => `
    <div class="warning-item ${warning.severity === 'critical' || warning.severity === 'high' ? 'severe' : 'medium'}">
      <div class="warning-title">
        ⚠️ ${warning.medication1} ↔ ${warning.medication2}
        <span style="float:right;font-size:0.8rem">(${warning.severity === 'critical' ? '严重' : warning.severity === 'high' ? '高风险' : '中等风险'})</span>
      </div>
      <div class="warning-desc">${warning.description}</div>
    </div>
  `).join('');
  
  panel.classList.remove('hidden');
}

function hideInteractionWarning() {
  const panel = document.getElementById('interactionWarning');
  panel.classList.add('hidden');
  pendingMedicationData = null;
}

async function confirmAddMedicationWithWarning() {
  if (!pendingMedicationData) return;
  
  try {
    const data = { ...pendingMedicationData, skip_warning: true };
    
    await fetchAPI('/medications', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    
    document.getElementById('medicationForm').reset();
    hideInteractionWarning();
    await loadMedications();
    await loadTodayRecords();
    await loadStats();
  } catch (err) {
    alert('添加失败: ' + err.message);
  }
}

async function checkInteractionsBeforeAdd(data) {
  try {
    const result = await fetchAPI('/medications/check-interaction', {
      method: 'POST',
      body: JSON.stringify({
        member_id: data.member_id,
        name: data.name,
        generic_name: data.generic_name,
        ingredients: data.ingredients
      })
    });
    
    return result;
  } catch (err) {
    console.error('检查相互作用失败:', err);
    return { warnings: [] };
  }
}

async function addMedication(e) {
  e.preventDefault();
  
  const data = {
    member_id: parseInt(document.getElementById('medMemberId').value),
    name: document.getElementById('medName').value,
    generic_name: document.getElementById('medGenericName').value || null,
    ingredients: document.getElementById('medIngredients').value || null,
    dosage: document.getElementById('medDosage').value,
    frequency: document.getElementById('medFrequency').value,
    times_per_day: parseInt(document.getElementById('medTimesPerDay').value),
    specific_times: document.getElementById('medSpecificTimes').value || null,
    start_date: document.getElementById('medStartDate').value,
    end_date: document.getElementById('medEndDate').value || null,
    notes: document.getElementById('medNotes').value || null
  };
  
  try {
    const interactionCheck = await checkInteractionsBeforeAdd(data);
    
    if (interactionCheck.warnings && interactionCheck.warnings.length > 0) {
      const criticalWarnings = interactionCheck.warnings.filter(w => 
        w.severity === 'critical' || w.severity === 'high'
      );
      
      if (criticalWarnings.length > 0) {
        pendingMedicationData = data;
        showInteractionWarning(criticalWarnings);
        return;
      }
    }
    
    await fetchAPI('/medications', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    
    document.getElementById('medicationForm').reset();
    await loadMedications();
    await loadTodayRecords();
    await loadStats();
  } catch (err) {
    alert('添加失败: ' + err.message);
  }
}

async function deleteMedication(id) {
  if (!confirm('确定要删除该药物吗？')) return;
  
  try {
    await fetchAPI(`/medications/${id}`, { method: 'DELETE' });
    await loadMedications();
  } catch (err) {
    alert('删除失败: ' + err.message);
  }
}

async function confirmTaken(id) {
  try {
    await fetchAPI(`/records/${id}/take`, {
      method: 'POST',
      body: JSON.stringify({ confirmed_by: 'user' })
    });
    
    await loadTodayRecords();
    await loadStats();
  } catch (err) {
    alert('确认失败: ' + err.message);
  }
}

function setupTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn');
  
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.dataset.tab;
      
      tabBtns.forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      
      btn.classList.add('active');
      document.getElementById(`${tabName}-tab`).classList.add('active');
    });
  });
}

function enableNotifications() {
  if (!('Notification' in window)) {
    alert('此浏览器不支持桌面通知');
    return;
  }
  
  Notification.requestPermission().then(permission => {
    if (permission === 'granted') {
      document.getElementById('enableNotifications').textContent = '🔔 通知已启用';
      document.getElementById('enableNotifications').disabled = true;
      showNotification('通知已启用', '您将按时收到服药提醒');
    }
  });
}

function showNotification(title, body) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, {
      body,
      icon: '💊',
      requireInteraction: true
    });
  }
}

async function checkReminders() {
  try {
    const reminders = await fetchAPI('/reminders/pending');
    
    if (reminders.length > 0 && !currentReminder) {
      currentReminder = reminders[0];
      showReminderPopup(currentReminder);
      
      showNotification(
        `⏰ ${currentReminder.memberName} - 服药提醒`,
        `${currentReminder.medicationName} (${currentReminder.dosage})`
      );
    }
  } catch (err) {
    console.error('检查提醒失败:', err);
  }
}

function showReminderPopup(reminder) {
  const popup = document.getElementById('notificationPopup');
  const details = document.getElementById('notificationDetails');
  
  details.innerHTML = `
    <div class="member">👤 ${reminder.memberName}</div>
    <div class="medication">💊 ${reminder.medicationName}</div>
    <div class="dosage">📦 ${reminder.dosage}</div>
  `;
  
  popup.classList.remove('hidden');
}

function hideReminderPopup() {
  document.getElementById('notificationPopup').classList.add('hidden');
  currentReminder = null;
}

async function confirmReminder() {
  if (currentReminder) {
    await confirmTaken(currentReminder.recordId);
    hideReminderPopup();
  }
}

function openPillboxSimulator() {
  window.open('/pillbox', '_blank');
}

async function init() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('medStartDate').value = today;
  
  setupTabs();
  
  document.getElementById('memberForm').addEventListener('submit', addMember);
  document.getElementById('medicationForm').addEventListener('submit', addMedication);
  document.getElementById('enableNotifications').addEventListener('click', enableNotifications);
  document.getElementById('openPillbox').addEventListener('click', openPillboxSimulator);
  document.getElementById('confirmTaken').addEventListener('click', confirmReminder);
  document.getElementById('dismissNotif').addEventListener('click', hideReminderPopup);
  document.getElementById('confirmAddMedication').addEventListener('click', confirmAddMedicationWithWarning);
  document.getElementById('cancelAddMedication').addEventListener('click', hideInteractionWarning);
  
  if ('Notification' in window && Notification.permission === 'granted') {
    document.getElementById('enableNotifications').textContent = '🔔 通知已启用';
    document.getElementById('enableNotifications').disabled = true;
  }
  
  await loadMembers();
  await loadMedications();
  await loadTodayRecords();
  await loadStats();
  
  setInterval(async () => {
    await loadTodayRecords();
    await loadStats();
    await checkReminders();
  }, 10000);
  
  console.log('家庭用药智能提醒系统已加载');
}

let prescriptionSamples = {};
let currentParsedDrugs = [];
let currentFamilyCircle = null;
let currentFamilyMember = null;

function updateAllMemberSelects() {
  const selects = [
    document.getElementById('medMemberId'),
    document.getElementById('prescriptionMemberId'),
    document.getElementById('familyCurrentUser')
  ];
  
  selects.forEach(select => {
    if (select) {
      select.innerHTML = members.map(member => 
        `<option value="${member.id}">${member.name}${member.relationship ? ` (${member.relationship})` : ''}</option>`
      ).join('');
    }
  });
  
  const inventorySelect = document.getElementById('inventoryMedication');
  if (inventorySelect) {
    inventorySelect.innerHTML = medications.map(med => 
      `<option value="${med.id}">${med.name} - ${med.member_name}</option>`
    ).join('');
  }
}

async function loadPrescriptionSamples() {
  try {
    const result = await fetchAPI('/prescriptions/samples/list');
    prescriptionSamples = result.data || {};
    
    const select = document.getElementById('prescriptionSample');
    if (select) {
      const options = Object.entries(prescriptionSamples).map(([key, sample]) => 
        `<option value="${key}">${sample.name}</option>`
      ).join('');
      select.innerHTML = `<option value="">-- 选择示例 --</option>` + options;
    }
  } catch (err) {
    console.error('加载处方模板失败:', err);
  }
}

function handleSampleChange() {
  const key = document.getElementById('prescriptionSample').value;
  if (key && prescriptionSamples[key]) {
    document.getElementById('prescriptionText').value = prescriptionSamples[key].content;
  }
}

async function parsePrescription() {
  const memberId = document.getElementById('prescriptionMemberId').value;
  const text = document.getElementById('prescriptionText').value.trim();
  
  if (!memberId) {
    alert('请先选择家庭成员');
    return;
  }
  
  if (!text) {
    alert('请输入处方内容或选择示例');
    return;
  }
  
  try {
    const result = await fetchAPI('/prescriptions/parse-text', {
      method: 'POST',
      body: JSON.stringify({ text, member_id: parseInt(memberId) })
    });
    
    if (result.success && result.data) {
      currentParsedDrugs = result.data.drugs || [];
      renderPrescriptionResults(result.data);
    }
  } catch (err) {
    alert('解析失败: ' + err.message);
  }
}

function renderPrescriptionResults(data) {
  const container = document.getElementById('prescriptionResults');
  const drugsDiv = document.getElementById('prescriptionDrugs');
  
  if (!data.drugs || data.drugs.length === 0) {
    drugsDiv.innerHTML = '<p>未识别到任何药物</p>';
  } else {
    drugsDiv.innerHTML = data.drugs.map(drug => `
      <div class="drug-card">
        <div class="drug-name">💊 ${drug.name}${drug.generic_name ? ` (${drug.generic_name})` : ''}</div>
        <div class="drug-detail">
          剂量: ${drug.dosage || '未识别'} | 
          频次: ${drug.frequency || '未识别'} | 
          ${drug.times_per_day ? drug.times_per_day + '次/日' : ''}
          ${drug.specific_times ? ' | 时间: ' + drug.specific_times : ''}
        </div>
      </div>
    `).join('');
  }
  
  container.classList.remove('hidden');
}

async function confirmPrescription() {
  const memberId = document.getElementById('prescriptionMemberId').value;
  
  if (currentParsedDrugs.length === 0) {
    alert('没有可添加的药物');
    return;
  }
  
  try {
    const result = await fetchAPI('/prescriptions/confirm', {
      method: 'POST',
      body: JSON.stringify({
        member_id: parseInt(memberId),
        drugs: currentParsedDrugs,
        raw_text: document.getElementById('prescriptionText').value
      })
    });
    
    if (result.success) {
      alert(`成功添加 ${result.data.added_count} 个药物提醒`);
      clearPrescription();
      await loadMedications();
      await loadTodayRecords();
      await loadStats();
    }
  } catch (err) {
    alert('确认失败: ' + err.message);
  }
}

function clearPrescription() {
  document.getElementById('prescriptionText').value = '';
  document.getElementById('prescriptionSample').value = '';
  document.getElementById('prescriptionResults').classList.add('hidden');
  currentParsedDrugs = [];
}

async function loadInventory() {
  try {
    const select = document.getElementById('inventoryMedication');
    if (select && select.value) {
      const result = await fetchAPI(`/inventory/medication/${select.value}`);
      if (result.success && result.data) {
        document.getElementById('inventoryQuantity').value = result.data.quantity || 0;
        document.getElementById('inventoryUnit').value = result.data.unit || '片';
        document.getElementById('inventoryThreshold').value = result.data.low_threshold || 10;
      }
    }
    
    await loadInventoryList();
    await checkLowStock();
  } catch (err) {
    console.error('加载库存失败:', err);
  }
}

async function loadInventoryList() {
  try {
    const result = await fetchAPI('/inventory');
    renderInventoryList(result.data || []);
  } catch (err) {
    console.error('加载库存列表失败:', err);
  }
}

function renderInventoryList(items) {
  const list = document.getElementById('inventoryList');
  
  if (!items || items.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="icon">📦</div><p>暂无库存记录</p></div>`;
    return;
  }
  
  list.innerHTML = items.map(item => {
    let status = 'good';
    if (item.quantity <= 3) status = 'critical';
    else if (item.quantity <= item.low_threshold) status = 'low';
    
    const daysRemaining = item.quantity > 0 && item.times_per_day > 0 
      ? Math.floor(item.quantity / item.times_per_day) 
      : 0;
    
    return `
      <li class="inventory-item">
        <div class="inventory-info">
          <div class="inventory-name">💊 ${item.name} (${item.member_name})</div>
          <div class="inventory-detail">
            每日用量: ${item.times_per_day || 1}次
            ${item.unit ? ` | 单位: ${item.unit}` : ''}
          </div>
        </div>
        <div class="inventory-quantity">
          <span class="quantity-badge ${status}">${item.quantity} ${item.unit || ''}</span>
          <span class="days-remaining">
            ${status === 'critical' ? '⚠️ 紧急' : status === 'low' ? '⚠️ 低库存' : '✓ 充足'}
            ${daysRemaining > 0 ? ` | 约${daysRemaining}天` : ''}
          </span>
        </div>
      </li>
    `;
  }).join('');
}

async function checkLowStock() {
  try {
    const result = await fetchAPI('/inventory/low-stock');
    const items = result.data || [];
    const panel = document.getElementById('lowStockAlerts');
    const content = document.getElementById('lowStockContent');
    
    if (items.length === 0) {
      panel.classList.add('hidden');
      return;
    }
    
    content.innerHTML = items.map(item => `
      <div class="warning-item ${item.is_critical ? 'severe' : 'medium'}">
        <div class="warning-title">
          ${item.is_critical ? '🚨' : '⚠️'} ${item.name} (${item.member_name})
        </div>
        <div class="warning-desc">
          当前库存: ${item.quantity} ${item.unit || ''} | 
          阈值: ${item.low_threshold} | 
          预计可用: ${item.days_remaining}天
        </div>
      </div>
    `).join('');
    
    panel.classList.remove('hidden');
  } catch (err) {
    console.error('检查低库存失败:', err);
  }
}

async function setInventory() {
  const medicationId = document.getElementById('inventoryMedication').value;
  const quantity = parseInt(document.getElementById('inventoryQuantity').value);
  const unit = document.getElementById('inventoryUnit').value;
  const lowThreshold = parseInt(document.getElementById('inventoryThreshold').value);
  
  if (!medicationId) {
    alert('请先选择药物');
    return;
  }
  
  try {
    await fetchAPI('/inventory/add-stock', {
      method: 'PUT',
      body: JSON.stringify({
        medication_id: parseInt(medicationId),
        quantity: quantity,
        unit: unit,
        low_threshold: lowThreshold
      })
    });
    
    alert('库存已更新');
    await loadInventory();
  } catch (err) {
    alert('设置库存失败: ' + err.message);
  }
}

function handleMedicationChange() {
  loadInventory();
}

async function loadFamilyCircles() {
  const memberId = document.getElementById('familyCurrentUser').value;
  if (!memberId) return;
  
  currentFamilyMember = parseInt(memberId);
  
  try {
    const result = await fetchAPI(`/family/member/${memberId}`);
    renderFamilyCircleList(result.data || []);
  } catch (err) {
    console.error('加载家庭圈失败:', err);
  }
}

function renderFamilyCircleList(circles) {
  const list = document.getElementById('familyCircleList');
  
  if (!circles || circles.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="icon">👨‍👩‍👧‍👦</div><p>暂无家庭圈</p></div>`;
    document.getElementById('familyCircleDetail').classList.add('hidden');
    return;
  }
  
  list.innerHTML = circles.map(circle => `
    <div class="family-circle-card${currentFamilyCircle && currentFamilyCircle.id === circle.circle_id ? ' selected' : ''}" 
         onclick="selectFamilyCircle(${circle.circle_id})">
      <div>
        <span class="circle-name">${circle.name}</span>
        <span class="circle-role ${circle.role}">${getRoleName(circle.role)}</span>
      </div>
      <div class="circle-stats">
        ${circle.member_count || 1} 位成员
      </div>
    </div>
  `).join('');
}

function getRoleName(role) {
  const names = { owner: '圈主', admin: '管理员', viewer: '查看者' };
  return names[role] || role;
}

async function createFamilyCircle() {
  const name = document.getElementById('familyCircleName').value.trim();
  const memberId = document.getElementById('familyCurrentUser').value;
  
  if (!name) {
    alert('请输入家庭圈名称');
    return;
  }
  
  if (!memberId) {
    alert('请选择当前用户');
    return;
  }
  
  try {
    const result = await fetchAPI('/family/create', {
      method: 'POST',
      body: JSON.stringify({
        name: name,
        created_by_member_id: parseInt(memberId)
      })
    });
    
    if (result.success) {
      document.getElementById('familyCircleName').value = '';
      alert('家庭圈创建成功');
      await loadFamilyCircles();
    }
  } catch (err) {
    alert('创建失败: ' + err.message);
  }
}

async function selectFamilyCircle(circleId) {
  if (!currentFamilyMember) return;
  
  try {
    const result = await fetchAPI(`/family/${circleId}/summary?viewer_member_id=${currentFamilyMember}`);
    
    if (result.success) {
      currentFamilyCircle = { id: circleId, ...result.data };
      renderFamilyCircleDetail(result.data);
      document.getElementById('familyCircleDetail').classList.remove('hidden');
      document.getElementById('familyCircleDetailName').textContent = result.data.name || '家庭圈详情';
    }
  } catch (err) {
    console.error('加载家庭圈详情失败:', err);
  }
}

function renderFamilyCircleDetail(summary) {
  const summaryDiv = document.getElementById('circleSummary');
  
  const adherencePercent = summary.today_total > 0 
    ? Math.round((summary.today_taken / summary.today_total) * 100) 
    : 100;
  
  const adherenceClass = adherencePercent >= 80 ? 'good' : adherencePercent >= 50 ? 'warning' : 'danger';
  
  summaryDiv.innerHTML = `
    <div class="summary-card">
      <div class="summary-value">${summary.member_count || 0}</div>
      <div class="summary-label">成员数</div>
    </div>
    <div class="summary-card">
      <div class="summary-value ${adherenceClass}">${adherencePercent}%</div>
      <div class="summary-label">今日服药率</div>
    </div>
    <div class="summary-card">
      <div class="summary-value ${summary.low_stock_count > 0 ? 'warning' : 'good'}">
        ${summary.low_stock_count || 0}
      </div>
      <div class="summary-label">库存预警</div>
    </div>
  `;
  
  loadFamilyMembers();
  loadFamilyRecords();
  loadFamilyInventory();
  loadFamilyActivity();
}

async function loadFamilyMembers() {
  if (!currentFamilyCircle) return;
  
  try {
    const result = await fetchAPI(`/family/${currentFamilyCircle.id}/members`);
    const container = document.getElementById('family-members-subtab');
    
    if (!result.data || result.data.length === 0) {
      container.innerHTML = '<p>暂无成员</p>';
      return;
    }
    
    container.innerHTML = `
      <ul class="subtab-list">
        ${result.data.map(member => `
          <li>
            <div class="member-row">
              <div class="member-info">
                <div class="member-avatar">${member.name.charAt(0)}</div>
                <div>
                  <div>${member.name}${member.relationship ? ` (${member.relationship})` : ''}</div>
                  <div class="list-item-detail">
                    <span class="circle-role ${member.role}">${getRoleName(member.role)}</span>
                    ${member.timezone ? ` | ${member.timezone}` : ''}
                  </div>
                </div>
              </div>
            </div>
          </li>
        `).join('')}
      </ul>
    `;
  } catch (err) {
    console.error('加载成员失败:', err);
  }
}

async function loadFamilyRecords() {
  if (!currentFamilyCircle || !currentFamilyMember) return;
  
  try {
    const result = await fetchAPI(`/family/${currentFamilyCircle.id}/today-records?viewer_member_id=${currentFamilyMember}`);
    const container = document.getElementById('family-records-subtab');
    
    if (!result.success || !result.data) {
      container.innerHTML = '<p>暂无数据</p>';
      return;
    }
    
    let html = '';
    for (const [memberName, records] of Object.entries(result.data)) {
      html += `<h4 style="margin-bottom: 0.5rem; color: #374151;">👤 ${memberName}</h4>`;
      
      if (!records || records.length === 0) {
        html += '<p style="color: #666; margin-bottom: 1rem;">今日暂无用药</p>';
        continue;
      }
      
      html += `<ul class="subtab-list" style="margin-bottom: 1rem;">
        ${records.map(record => {
          const time = new Date(record.scheduled_time);
          const timeStr = time.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
          return `
            <li>
              <div class="record-item">
                <div>
                  <div>💊 ${record.medication_name}</div>
                  <div class="list-item-detail">⏰ ${timeStr} | ${record.dosage}</div>
                </div>
                <span class="record-status ${record.status}">
                  ${record.status === 'taken' ? '已服' : record.status === 'missed' ? '漏服' : '待服'}
                </span>
              </div>
            </li>
          `;
        }).join('')}
      </ul>`;
    }
    
    container.innerHTML = html || '<p>暂无用药记录</p>';
  } catch (err) {
    console.error('加载今日记录失败:', err);
  }
}

async function loadFamilyInventory() {
  if (!currentFamilyCircle || !currentFamilyMember) return;
  
  try {
    const result = await fetchAPI(`/family/${currentFamilyCircle.id}/inventory?viewer_member_id=${currentFamilyMember}`);
    const container = document.getElementById('family-inventory-subtab');
    
    if (!result.success || !result.data || result.data.length === 0) {
      container.innerHTML = '<p>暂无库存数据</p>';
      return;
    }
    
    container.innerHTML = `
      <ul class="subtab-list">
        ${result.data.map(item => {
          let status = 'good';
          if (item.quantity <= 3) status = 'critical';
          else if (item.quantity <= item.low_threshold) status = 'low';
          
          return `
            <li>
              <div class="record-item">
                <div>
                  <div>💊 ${item.name} (${item.member_name})</div>
                  <div class="list-item-detail">
                    每日${item.times_per_day || 1}次 
                    ${item.days_remaining !== undefined ? ` | 约${item.days_remaining}天` : ''}
                  </div>
                </div>
                <span class="quantity-badge ${status}">${item.quantity} ${item.unit || ''}</span>
              </div>
            </li>
          `;
        }).join('')}
      </ul>
    `;
  } catch (err) {
    console.error('加载库存失败:', err);
  }
}

async function loadFamilyActivity() {
  if (!currentFamilyCircle || !currentFamilyMember) return;
  
  try {
    const result = await fetchAPI(`/family/${currentFamilyCircle.id}/activity?viewer_member_id=${currentFamilyMember}&limit=30`);
    const container = document.getElementById('family-activity-subtab');
    
    if (!result.success || !result.data || result.data.length === 0) {
      container.innerHTML = '<p>暂无活动记录</p>';
      return;
    }
    
    container.innerHTML = `
      <ul class="subtab-list">
        ${result.data.map(item => `
          <li>
            <div class="activity-item">
              <div class="activity-icon">${item.type === 'medication_taken' ? '✅' : item.type === 'prescription_created' ? '📋' : '📌'}</div>
              <div class="activity-content">
                <div class="activity-text">${item.description}</div>
                <div class="activity-time">${new Date(item.time).toLocaleString('zh-CN')}</div>
              </div>
            </div>
          </li>
        `).join('')}
      </ul>
    `;
  } catch (err) {
    console.error('加载活动失败:', err);
  }
}

function setupSubTabs() {
  const subTabBtns = document.querySelectorAll('.small-tabs .tab-btn');
  
  subTabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.dataset.subtab;
      
      subTabBtns.forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.subtab-content').forEach(c => c.classList.remove('active'));
      
      btn.classList.add('active');
      document.getElementById(`${tabName}-subtab`).classList.add('active');
    });
  });
}

window.selectFamilyCircle = selectFamilyCircle;

async function init() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('medStartDate').value = today;
  
  setupTabs();
  setupSubTabs();
  
  document.getElementById('memberForm').addEventListener('submit', addMember);
  document.getElementById('medicationForm').addEventListener('submit', addMedication);
  document.getElementById('enableNotifications').addEventListener('click', enableNotifications);
  document.getElementById('openPillbox').addEventListener('click', openPillboxSimulator);
  document.getElementById('confirmTaken').addEventListener('click', confirmReminder);
  document.getElementById('dismissNotif').addEventListener('click', hideReminderPopup);
  document.getElementById('confirmAddMedication').addEventListener('click', confirmAddMedicationWithWarning);
  document.getElementById('cancelAddMedication').addEventListener('click', hideInteractionWarning);
  
  document.getElementById('prescriptionSample').addEventListener('change', handleSampleChange);
  document.getElementById('parsePrescription').addEventListener('click', parsePrescription);
  document.getElementById('confirmPrescription').addEventListener('click', confirmPrescription);
  document.getElementById('clearPrescription').addEventListener('click', clearPrescription);
  
  document.getElementById('inventoryMedication').addEventListener('change', handleMedicationChange);
  document.getElementById('setInventory').addEventListener('click', setInventory);
  
  document.getElementById('familyCurrentUser').addEventListener('change', loadFamilyCircles);
  document.getElementById('createFamilyCircle').addEventListener('click', createFamilyCircle);
  
  if ('Notification' in window && Notification.permission === 'granted') {
    document.getElementById('enableNotifications').textContent = '🔔 通知已启用';
    document.getElementById('enableNotifications').disabled = true;
  }
  
  await loadMembers();
  updateAllMemberSelects();
  await loadMedications();
  updateAllMemberSelects();
  await loadTodayRecords();
  await loadStats();
  await loadPrescriptionSamples();
  await loadInventory();
  await loadFamilyCircles();
  
  setInterval(async () => {
    await loadTodayRecords();
    await loadStats();
    await checkReminders();
  }, 10000);
  
  console.log('家庭用药智能提醒系统已加载');
}

window.deleteMember = deleteMember;
window.deleteMedication = deleteMedication;
window.confirmTaken = confirmTaken;

init();
