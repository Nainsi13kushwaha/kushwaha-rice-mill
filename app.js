// ========================================
//   KUSHWAHA RICE MILL - JavaScript Logic
// ========================================

// ---- DATA STORE (localStorage) ----
let records = JSON.parse(localStorage.getItem('kmRecords') || '[]');
let registrations = JSON.parse(localStorage.getItem('kmRegistrations') || '[]');

// ---- ON LOAD ----
window.addEventListener('DOMContentLoaded', () => {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('entryDate').value = today;

  updateHeaderDate();
  setInterval(updateHeaderDate, 1000);

  renderTable(records);
  updateStats();
  renderQueueList();
  renderRegistrations();

  document.getElementById('quantity').addEventListener('input', calcTotal);
  document.getElementById('pricePerKg').addEventListener('input', calcTotal);

  // Auto-refresh registrations every 10 seconds
  setInterval(() => {
    registrations = JSON.parse(localStorage.getItem('kmRegistrations') || '[]');
    renderRegistrations();
  }, 10000);
});

function updateHeaderDate() {
  const now = new Date();
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const timeStr = now.toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateStr = now.toLocaleDateString('hi-IN', options);
  document.getElementById('headerDate').innerHTML = `📅 ${dateStr} &nbsp;|&nbsp; ⏰ ${timeStr}`;
}

// ---- TAB SWITCHING ----
function showTab(tab) {
  document.querySelectorAll('.tab-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(tab).classList.add('active');
  const tabBtn = document.getElementById('tab-' + tab);
  if (tabBtn) tabBtn.classList.add('active');

  if (tab === 'records') renderTable(records);
  if (tab === 'queue') renderQueueList();
  if (tab === 'registrations') {
    registrations = JSON.parse(localStorage.getItem('kmRegistrations') || '[]');
    renderRegistrations();
  }
}

// ---- LIVE TOTAL CALC (form) ----
function calcTotal() {
  const qty = parseFloat(document.getElementById('quantity').value) || 0;
  const rate = parseFloat(document.getElementById('pricePerKg').value) || 0;
  const total = qty * rate;
  const preview = document.getElementById('totalPreview');
  if (qty > 0 && rate > 0) {
    preview.style.display = 'flex';
    document.getElementById('totalAmount').textContent = '₹ ' + formatNum(total);
  } else {
    preview.style.display = 'none';
  }
}

// ---- ADD RECORD ----
function addRecord() {
  const date = document.getElementById('entryDate').value;
  const name = document.getElementById('customerName').value.trim();
  const phone = document.getElementById('customerPhone').value.trim();
  const riceType = document.getElementById('riceType').value;
  const qty = parseFloat(document.getElementById('quantity').value) || 0;
  const rate = parseFloat(document.getElementById('pricePerKg').value) || 0;
  const status = document.getElementById('status').value;
  const payment = document.getElementById('paymentStatus').value;
  const notes = document.getElementById('notes').value.trim();

  // Validation
  if (!date) { showToast('⚠️ कृपया तारीख चुनें!', 'error'); return; }
  if (!name) { showToast('⚠️ Customer का नाम दर्ज करें!', 'error'); return; }
  if (qty <= 0) { showToast('⚠️ Quantity दर्ज करें!', 'error'); return; }

  const total = qty * rate;

  const record = {
    id: Date.now(),
    date, name, phone, riceType,
    qty, rate, total,
    status, payment, notes,
    createdAt: new Date().toISOString()
  };

  records.unshift(record);
  saveRecords();
  renderTable(records);
  updateStats();
  renderQueueList();
  clearForm();
  showToast('✅ Record सफलतापूर्वक जोड़ा गया!', 'success');
}

// ---- CLEAR FORM ----
function clearForm() {
  document.getElementById('customerName').value = '';
  document.getElementById('customerPhone').value = '';
  document.getElementById('riceType').value = '';
  document.getElementById('quantity').value = '';
  document.getElementById('pricePerKg').value = '';
  document.getElementById('status').value = 'Present';
  document.getElementById('paymentStatus').value = 'Paid';
  document.getElementById('notes').value = '';
  document.getElementById('totalPreview').style.display = 'none';
}

// ---- DELETE RECORD ----
function deleteRecord(id) {
  if (!confirm('क्या आप इस record को delete करना चाहते हैं?')) return;
  records = records.filter(r => r.id !== id);
  saveRecords();
  renderTable(records);
  updateStats();
  showToast('🗑️ Record delete हो गया!', 'info');
}

// ---- CLEAR ALL ----
function clearAllData() {
  if (!confirm('⚠️ सभी records delete होंगे! क्या आप confirm करते हैं?')) return;
  records = [];
  saveRecords();
  renderTable(records);
  updateStats();
  showToast('🗑️ सभी records delete हो गए!', 'error');
}

// ---- SAVE TO LOCALSTORAGE ----
function saveRecords() {
  localStorage.setItem('kmRecords', JSON.stringify(records));
}

// ---- RENDER TABLE ----
function renderTable(data) {
  const tbody = document.getElementById('recordsBody');
  if (data.length === 0) {
    tbody.innerHTML = `
      <tr class="empty-row">
        <td colspan="11">
          <div class="empty-state">
            <i class="fas fa-inbox"></i>
            <p>कोई record नहीं मिला।</p>
          </div>
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = data.map((r, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${formatDate(r.date)}</td>
      <td><strong>${escHtml(r.name)}</strong></td>
      <td>${r.phone || '—'}</td>
      <td>${r.riceType || '—'}</td>
      <td><strong>${r.qty} kg</strong></td>
      <td>${r.rate ? '₹' + formatNum(r.rate) : '—'}</td>
      <td><strong style="color: var(--primary)">₹${formatNum(r.total)}</strong></td>
      <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
      <td><span class="badge badge-${r.payment.toLowerCase()}">${r.payment}</span></td>
      <td><button class="btn-delete" onclick="deleteRecord(${r.id})"><i class="fas fa-trash"></i></button></td>
    </tr>
  `).join('');
}

// ---- FILTER RECORDS ----
function filterRecords() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  const filterDate = document.getElementById('filterDate').value;
  const filterStatus = document.getElementById('filterStatus').value;

  const filtered = records.filter(r => {
    const nameMatch = r.name.toLowerCase().includes(search);
    const dateMatch = !filterDate || r.date === filterDate;
    const statusMatch = !filterStatus || r.status === filterStatus;
    return nameMatch && dateMatch && statusMatch;
  });

  renderTable(filtered);
}

// ---- UPDATE STATS ----
function updateStats() {
  const today = new Date().toISOString().split('T')[0];
  const uniqueCustomers = new Set(records.map(r => r.name)).size;
  const presentToday = records.filter(r => r.date === today && r.status === 'Present').length;
  const totalQty = records.reduce((sum, r) => sum + (r.qty || 0), 0);
  const totalRevenue = records.reduce((sum, r) => sum + (r.total || 0), 0);

  document.getElementById('totalCustomers').textContent = uniqueCustomers;
  document.getElementById('presentToday').textContent = presentToday;
  document.getElementById('totalQty').textContent = formatNum(totalQty) + ' kg';
  document.getElementById('totalRevenue').textContent = '₹' + formatNum(totalRevenue);
}

// ---- EXPORT CSV ----
function exportCSV() {
  if (records.length === 0) { showToast('⚠️ Export के लिए कोई data नहीं है!', 'error'); return; }

  const headers = ['#', 'Date', 'Name', 'Phone', 'Rice Type', 'Qty(kg)', 'Rate(₹)', 'Total(₹)', 'Status', 'Payment', 'Notes'];
  const rows = records.map((r, i) => [
    i + 1, r.date, r.name, r.phone, r.riceType,
    r.qty, r.rate, r.total, r.status, r.payment, r.notes
  ]);

  const csvContent = [headers, ...rows].map(row =>
    row.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(',')
  ).join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `KushwahaMillRecords_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('📥 CSV Export हो गया!', 'success');
}

// ========================================
//   QUEUE MANAGEMENT
// ========================================
function renderQueueList() {
  const today = new Date().toISOString().split('T')[0];
  const todayRecords = records
    .filter(r => r.date === today)
    .sort((a, b) => a.id - b.id); // oldest first = queue order

  // Set today date display
  const dateEl = document.getElementById('queueTodayDate');
  if (dateEl) dateEl.textContent = formatDate(today);

  const openTime = document.getElementById('millOpenTime') ? document.getElementById('millOpenTime').value : '08:00';
  const avgMin = parseInt(document.getElementById('avgTimePerCustomer') ? document.getElementById('avgTimePerCustomer').value : 30);

  // Count statuses
  const waiting  = todayRecords.filter(r => r.queueStatus === 'Waiting'  || !r.queueStatus).length;
  const serving  = todayRecords.filter(r => r.queueStatus === 'Serving').length;
  const done     = todayRecords.filter(r => r.queueStatus === 'Done').length;

  const qTotal   = document.getElementById('q_total');   if (qTotal) qTotal.textContent = todayRecords.length;
  const qWaiting = document.getElementById('q_waiting'); if (qWaiting) qWaiting.textContent = waiting;
  const qServing = document.getElementById('q_serving'); if (qServing) qServing.textContent = serving;
  const qDone    = document.getElementById('q_done');    if (qDone) qDone.textContent = done;

  // Live banner
  const servingRecord = todayRecords.find(r => r.queueStatus === 'Serving');
  const nextRecord    = todayRecords.find(r => r.queueStatus === 'Waiting' || !r.queueStatus);
  const remaining     = todayRecords.filter(r => r.queueStatus !== 'Done').length;

  const qbServing = document.getElementById('qb_serving_name');
  const qbNext    = document.getElementById('qb_next_name');
  const qbRem     = document.getElementById('qb_remaining');
  if (qbServing) qbServing.textContent = servingRecord ? servingRecord.name : '—';
  if (qbNext)    qbNext.textContent    = nextRecord    ? nextRecord.name    : '—';
  if (qbRem)     qbRem.textContent     = remaining;

  // Build queue cards
  const queueList = document.getElementById('queueList');
  if (!queueList) return;

  if (todayRecords.length === 0) {
    queueList.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>आज कोई customer नहीं जोड़ा गया।</p></div>';
    return;
  }

  // Calculate estimated times
  const [openH, openM] = openTime.split(':').map(Number);
  let runMin = openH * 60 + openM;

  queueList.innerHTML = todayRecords.map((r, idx) => {
    const qNum = idx + 1;
    const status = r.queueStatus || 'Waiting';
    const estStart = minutesToTime(runMin);
    if (status !== 'Done') runMin += avgMin;

    const statusClass = status === 'Serving' ? 'qs-serving' : status === 'Done' ? 'qs-done' : 'qs-waiting';
    const statusIcon  = status === 'Serving' ? '⚙️' : status === 'Done' ? '✅' : '⏳';

    return `
      <div class="queue-item ${statusClass}">
        <div class="qi-token">${qNum}</div>
        <div class="qi-info">
          <div class="qi-name">${escHtml(r.name)}</div>
          <div class="qi-meta">
            <span><i class="fas fa-seedling"></i> ${r.riceType || '—'}</span>
            <span><i class="fas fa-weight"></i> ${r.qty} kg</span>
            <span><i class="fas fa-phone"></i> ${r.phone || '—'}</span>
          </div>
        </div>
        <div class="qi-time">
          <div class="qi-est">${status === 'Done' ? '✅ पूरा' : '⏰ ' + estStart + ' बजे'}</div>
          <div class="qi-status-badge">${statusIcon} ${status}</div>
        </div>
        <div class="qi-actions">
          ${status === 'Waiting' ? `<button class="qbtn qbtn-start" onclick="setQueueStatus(${r.id},'Serving')"><i class="fas fa-play"></i> शुरू</button>` : ''}
          ${status === 'Serving' ? `<button class="qbtn qbtn-done" onclick="setQueueStatus(${r.id},'Done')"><i class="fas fa-check"></i> पूरा</button>` : ''}
          ${status === 'Done'    ? `<button class="qbtn qbtn-reset" onclick="setQueueStatus(${r.id},'Waiting')"><i class="fas fa-undo"></i> Reset</button>` : ''}
        </div>
      </div>`;
  }).join('');
}

function setQueueStatus(id, status) {
  const idx = records.findIndex(r => r.id === id);
  if (idx === -1) return;
  records[idx].queueStatus = status;
  saveRecords();
  renderQueueList();
  updateStats();
  const msg = status === 'Serving' ? '⚙️ Serving शुरू हो गई!' : status === 'Done' ? '✅ पूरा हो गया!' : '↩️ Reset हो गया!';
  showToast(msg, 'success');
}

function minutesToTime(totalMin) {
  const h = Math.floor(totalMin / 60) % 24;
  const m = totalMin % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 || 12;
  return `${hh}:${String(m).padStart(2,'0')} ${ampm}`;
}

// ========================================
//   REGISTRATION MANAGEMENT (Admin View)
// ========================================
function renderRegistrations() {
  registrations = JSON.parse(localStorage.getItem('kmRegistrations') || '[]');
  const grid = document.getElementById('regCardsGrid');
  if (!grid) return;

  if (registrations.length === 0) {
    grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><i class="fas fa-inbox"></i><p>अभी कोई registration नहीं आई। Customer registration page से register करें।</p></div>';
    return;
  }

  grid.innerHTML = registrations.map((r, i) => `
    <div class="reg-card ${r.approved ? 'reg-approved' : ''}">
      <div class="reg-card-header">
        <div class="reg-token">KRM-${String(r.queueNo).padStart(3,'0')}</div>
        <div class="reg-time">${new Date(r.createdAt).toLocaleString('hi-IN')}</div>
      </div>
      <div class="reg-card-body">
        <div class="reg-field"><i class="fas fa-user"></i> <strong>${escHtml(r.name)}</strong></div>
        <div class="reg-field"><i class="fas fa-phone"></i> ${r.phone}</div>
        <div class="reg-field"><i class="fas fa-map-marker-alt"></i> ${escHtml(r.address || '—')}</div>
        <div class="reg-field"><i class="fas fa-seedling"></i> ${r.riceType || '—'}</div>
        <div class="reg-field"><i class="fas fa-weight"></i> ${r.quantity ? r.quantity + ' kg (approx)' : '—'}</div>
        <div class="reg-field"><i class="fas fa-clock"></i> ${r.preferredTime || '—'}</div>
        ${r.notes ? `<div class="reg-field"><i class="fas fa-sticky-note"></i> ${escHtml(r.notes)}</div>` : ''}
      </div>
      <div class="reg-card-footer">
        ${!r.approved
          ? `<button class="qbtn qbtn-start" onclick="approveReg(${i})"><i class="fas fa-check"></i> Approve</button>`
          : `<span class="badge badge-present">✅ Approved</span>`
        }
        <button class="qbtn qbtn-reset" onclick="deleteReg(${i})"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `).join('');
}

function approveReg(idx) {
  registrations[idx].approved = true;
  localStorage.setItem('kmRegistrations', JSON.stringify(registrations));
  renderRegistrations();
  showToast('✅ Registration Approve हो गई!', 'success');
}

function deleteReg(idx) {
  if (!confirm('इस registration को delete करें?')) return;
  registrations.splice(idx, 1);
  localStorage.setItem('kmRegistrations', JSON.stringify(registrations));
  renderRegistrations();
  showToast('🗑️ Deleted!', 'info');
}

function clearAllRegistrations() {
  if (!confirm('सभी registrations delete होंगी!')) return;
  registrations = [];
  localStorage.setItem('kmRegistrations', JSON.stringify(registrations));
  renderRegistrations();
  showToast('🗑️ सभी registrations delete हुईं!', 'error');
}

function exportRegCSV() {
  if (registrations.length === 0) { showToast('⚠️ कोई data नहीं!', 'error'); return; }
  const headers = ['Token', 'Name', 'Phone', 'Address', 'Rice Type', 'Quantity(kg)', 'Preferred Time', 'Notes', 'Status', 'Registered At'];
  const rows = registrations.map(r => [
    'KRM-' + String(r.queueNo).padStart(3,'0'),
    r.name, r.phone, r.address, r.riceType, r.quantity,
    r.preferredTime, r.notes,
    r.approved ? 'Approved' : 'Pending',
    new Date(r.createdAt).toLocaleString('hi-IN')
  ]);
  const csv = [headers, ...rows].map(row =>
    row.map(c => `"${String(c||'').replace(/"/g,'""')}"`).join(',')
  ).join('\n');
  const blob = new Blob(['\uFEFF' + csv], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'KushwahaRegistrations.csv'; a.click();
  URL.revokeObjectURL(url);
  showToast('📥 Export हो गया!', 'success');
}

// ========================================
//   CALCULATOR LOGIC
// ========================================
let calcExpr = '';
let justCalculated = false;

function calcInput(val) {
  const operators = ['+', '-', '×', '÷', '%'];
  if (justCalculated && !operators.includes(val)) {
    calcExpr = '';
    justCalculated = false;
  }
  if (justCalculated && operators.includes(val)) {
    justCalculated = false;
  }
  calcExpr += val;
  document.getElementById('calcExpression').textContent = calcExpr;
  updateCalcDisplay();
}

function calcClear() {
  calcExpr = '';
  justCalculated = false;
  document.getElementById('calcExpression').textContent = '';
  document.getElementById('calcResult').textContent = '0';
}

function calcDel() {
  calcExpr = calcExpr.slice(0, -1);
  document.getElementById('calcExpression').textContent = calcExpr;
  updateCalcDisplay();
}

function calcEquals() {
  try {
    const expr = calcExpr
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/--/g, '+');

    const result = Function('"use strict"; return (' + expr + ')')();
    const formatted = parseFloat(result.toFixed(10)).toString();
    document.getElementById('calcExpression').textContent = calcExpr + ' =';
    document.getElementById('calcResult').textContent = formatted;
    calcExpr = formatted;
    justCalculated = true;
  } catch (e) {
    document.getElementById('calcResult').textContent = 'Error';
    calcExpr = '';
  }
}

function updateCalcDisplay() {
  try {
    const expr = calcExpr
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/--/g, '+');
    if (expr === '' || /[+\-*/]$/.test(expr)) return;
    const result = Function('"use strict"; return (' + expr + ')')();
    if (isFinite(result)) {
      document.getElementById('calcResult').textContent = parseFloat(result.toFixed(10)).toString();
    }
  } catch(e) {}
}

// ---- RICE MILL CALCULATOR ----
function calcRice() {
  const qty = parseFloat(document.getElementById('rcQty').value) || 0;
  const rate = parseFloat(document.getElementById('rcRate').value) || 0;
  const discount = parseFloat(document.getElementById('rcDiscount').value) || 0;
  const extra = parseFloat(document.getElementById('rcExtra').value) || 0;

  const subtotal = qty * rate;
  const discountAmt = subtotal * (discount / 100);
  const total = subtotal - discountAmt + extra;

  document.getElementById('rcSubtotal').textContent = '₹ ' + formatNum(subtotal);
  document.getElementById('rcDiscountAmt').textContent = '- ₹ ' + formatNum(discountAmt);
  document.getElementById('rcExtraAmt').textContent = '+ ₹ ' + formatNum(extra);
  document.getElementById('rcTotal').textContent = '₹ ' + formatNum(total);
}

// ========================================
//   UTILITIES
// ========================================
function formatNum(n) {
  if (!n && n !== 0) return '0';
  return parseFloat(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

function formatDate(d) {
  if (!d) return '—';
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y}`;
}

function escHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = 'toast ' + type + ' show';
  setTimeout(() => { toast.className = 'toast'; }, 3000);
}
