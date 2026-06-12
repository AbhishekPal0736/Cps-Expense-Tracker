/* ================================================
   app.js — Kharcha Tracker — Pura Logic
   ================================================

   FEATURES:
   1. Har din alag — aaj ka balance sirf aaj ka
   2. Purana data hamesha safe localStorage mein
   3. Date Tabs: Aaj | Kal | Sab | Koi Din
   4. CSV Export, Print, JSON Backup/Restore
   5. Search, Filter, Sort
*/


/* ===================================================
   SECTION 1: DOM ELEMENTS PAKDNA
   Sab zaroori HTML elements ek baar pakdo
   =================================================== */

const descriptionInput  = document.getElementById('description');
const amountInput       = document.getElementById('amount');
const categorySelect    = document.getElementById('category');
const dateInput         = document.getElementById('date');
const addBtn            = document.getElementById('addBtn');
const resetBtn          = document.getElementById('resetBtn');
const errorMsg          = document.getElementById('errorMsg');

// Balance cards
const totalBalanceEl    = document.getElementById('totalBalance');
const totalIncomeEl     = document.getElementById('totalIncome');
const totalExpenseEl    = document.getElementById('totalExpense');
const balanceLabelEl    = document.getElementById('balanceLabel');
// balanceLabelEl: "Aaj ka Balance" / "Kal ka Balance" etc.

// List
const transactionList   = document.getElementById('transactionList');
const emptyState        = document.getElementById('emptyState');
const countBadge        = document.getElementById('countBadge');

// Toast
const toastEl           = document.getElementById('toast');

// Filters
const searchInput       = document.getElementById('searchInput');
const filterType        = document.getElementById('filterType');
const filterCategory    = document.getElementById('filterCategory');
const sortOrder         = document.getElementById('sortOrder');

// Date Tabs — NAYA
const dateTabs          = document.getElementById('dateTabs');
// Parent div jisme sab tab buttons hain

const todayTabDate      = document.getElementById('todayTabDate');
// Aaj tab ke andar chhoti date text

const yesterdayTabDate  = document.getElementById('yesterdayTabDate');
// Kal tab ke andar chhoti date text

const customDateWrap    = document.getElementById('customDateWrap');
// Custom date picker ka wrapper (show/hide hoga)

const viewDatePicker    = document.getElementById('viewDatePicker');
// Custom date input

// Export buttons
const exportCsvBtn      = document.getElementById('exportCsvBtn');
const printBtn          = document.getElementById('printBtn');
const exportJsonBtn     = document.getElementById('exportJsonBtn');
const restoreBtn        = document.getElementById('restoreBtn');
const restoreFileInput  = document.getElementById('restoreFileInput');


/* ===================================================
   SECTION 2: CATEGORY ICONS
   =================================================== */
const categoryIcons = {
  khana: '🍔', safar: '🚗', bill: '💡',
  shopping: '🛍️', health: '🏥',
  entertainment: '🎬', income: '💰', other: '📦',
};


/* ===================================================
   SECTION 3: CURRENT VIEW STATE — NAYA
   
   currentView = Abhi kaunsa tab selected hai?
   'today'     → Aaj ki date ki entries
   'yesterday' → Kal ki date ki entries
   'all'       → Sab entries (puri history)
   'custom'    → User ne jo date choose ki woh
   
   Ye ek "state variable" hai — UI is par depend karta hai
   =================================================== */
let currentView = 'today';
/*
  let = Ye baad mein change hoga jab user tab badlega
*/


/* ===================================================
   SECTION 4: DATA STORE
   Sab transactions ek array mein — localStorage se load
   =================================================== */
let transactions = loadFromStorage();


/* ===================================================
   SECTION 5: LOCALSTORAGE
   =================================================== */
function saveToStorage() {
  localStorage.setItem('kharcha-v2', JSON.stringify(transactions));
  /*
    'kharcha-v2': Naya key — purane 'kharcha-tracker-data' se alag
    Taaki purana data conflict na kare
  */
}

function loadFromStorage() {
  const raw = localStorage.getItem('kharcha-v2');
  if (!raw) return [];
  try { return JSON.parse(raw); }
  catch { return []; }
}


/* ===================================================
   SECTION 6: DATE HELPER FUNCTIONS — NAYA

   Ye functions dates ke saath kaam karne mein madad karte hain
   "Aaj ki date kya hai?", "Kal ki date kya thi?" — ye sab
   =================================================== */

// Kisi bhi date ka "YYYY-MM-DD" string banana
function toDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
  // Result: "2026-06-12"
}

// Aaj ki date string
function getTodayStr() {
  return toDateString(new Date());
  // new Date() = Current date/time
}

// Kal (yesterday) ki date string
function getYesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  /*
    setDate: Date set karo
    getDate() - 1: Aaj se 1 din pehle = Kal
    
    Example: Aaj 12 hai → d.setDate(11) → 11 June
    Month boundary bhi handle hota hai automatically:
    1 June → setDate(0) → 31 May (auto!)
  */
  return toDateString(d);
}

// "2026-06-12" ko "12 Jun 2026" readable format mein
function formatDate(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  // T00:00:00 lagana zaroori — warna timezone se date shift ho jaati
  return date.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}

// File names ke liye "2026-06-12"
function getTodayString() {
  return getTodayStr();
}


/* ===================================================
   SECTION 7: DATE TABS INITIALIZE — NAYA

   Page load hone par:
   - Tabs mein dates likhna
   - Aaj ki date form mein set karna
   =================================================== */
function initDateTabs() {
  const todayStr     = getTodayStr();
  const yesterdayStr = getYesterdayStr();

  // Tab buttons ke andar chhoti date text set karo
  todayTabDate.textContent     = formatDate(todayStr);
  // Aaj tab: "12 Jun 2026"

  yesterdayTabDate.textContent = formatDate(yesterdayStr);
  // Kal tab: "11 Jun 2026"

  // Form mein bhi aaj ki date set karo
  dateInput.value = todayStr;

  // Custom date picker mein bhi aaj ki date default
  viewDatePicker.value = todayStr;
}

initDateTabs(); // Page load hone par call karo


/* ===================================================
   SECTION 8: ACTIVE DATE KI STRING NIKALNA — NAYA

   currentView ke hisab se kaunsi date filter karni hai?
   'today'     → Aaj ki date
   'yesterday' → Kal ki date
   'all'       → null (matlab sab dikhao, koi filter nahi)
   'custom'    → User ka chosen date
   =================================================== */
function getActiveDateFilter() {
  if (currentView === 'today')     return getTodayStr();
  if (currentView === 'yesterday') return getYesterdayStr();
  if (currentView === 'all')       return null;
  // null = Koi date filter nahi — sab transactions dikhao

  if (currentView === 'custom')    return viewDatePicker.value || getTodayStr();
  // viewDatePicker.value = User ne jo date choose ki
  // Agar kuch nahi choose kiya toh aaj ki date

  return null;
}


/* ===================================================
   SECTION 9: TAB SWITCH KARNA — NAYA

   User koi tab click kare toh:
   1. currentView update karo
   2. Active class move karo
   3. Custom date picker show/hide karo
   4. List aur balance update karo
   =================================================== */
function switchTab(view) {
  currentView = view;
  // State update — ye variable ab 'today'/'yesterday'/'all'/'custom' hoga

  // Sab tabs se 'active' class hatao
  dateTabs.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
    /*
      classList.remove: Element se ek class hatao
      .forEach: Har tab button par loop
    */
  });

  // Sirf selected tab par 'active' class lagao
  const activeTab = dateTabs.querySelector(`[data-view="${view}"]`);
  /*
    Attribute selector: [data-view="today"] wala button dhundho
    Template literal se dynamic selector banaya
  */
  if (activeTab) activeTab.classList.add('active');
  // classList.add: Element mein class jodo

  // Custom date picker show/hide
  customDateWrap.style.display = (view === 'custom') ? 'block' : 'none';
  /*
    Ternary: Agar view 'custom' hai toh 'block' (dikhao), warna 'none' (chhupao)
    style.display directly CSS property set karta hai
  */

  // Balance label update karo
  if (view === 'today')     balanceLabelEl.textContent = 'Aaj ka Balance';
  else if (view === 'yesterday') balanceLabelEl.textContent = 'Kal ka Balance';
  else if (view === 'all')  balanceLabelEl.textContent = 'Kul Balance';
  else                       balanceLabelEl.textContent = 'Is Din ka Balance';

  renderAll(); // List aur balance dono update karo
}

// Tab buttons par click listener lagao
dateTabs.addEventListener('click', function(e) {
  const btn = e.target.closest('.tab-btn');
  // Closest: Click target ya uska parent .tab-btn dhundho
  // (Span par click kiya toh bhi parent button milega)

  if (!btn) return;

  const view = btn.dataset.view;
  // data-view attribute ki value nikalo
  // btn.dataset.view = "today" / "yesterday" / "all" / "custom"

  switchTab(view);
});

// Custom date change hone par list update karo
viewDatePicker.addEventListener('change', function() {
  if (currentView === 'custom') renderAll();
  // Sirf tab bhi custom selected ho tabhee
});


/* ===================================================
   SECTION 10: FORM VALIDATION
   =================================================== */
function validateForm() {
  const desc   = descriptionInput.value.trim();
  const amount = parseFloat(amountInput.value);

  if (!desc) { showError('Kharche ka description likho!'); return false; }
  if (!amount || amount <= 0 || isNaN(amount)) {
    showError('Sahi amount likho (0 se zyada)!'); return false;
  }
  if (!dateInput.value) { showError('Tarikh chunna zaroori hai!'); return false; }

  showError('');
  return true;
}

function showError(msg) { errorMsg.textContent = msg; }


/* ===================================================
   SECTION 11: TRANSACTION ADD KARNA
   =================================================== */
function addTransaction() {
  if (!validateForm()) return;

  const typeRadio = document.querySelector('input[name="type"]:checked');
  const type = typeRadio.value;

  const transaction = {
    id:          Date.now(),
    description: descriptionInput.value.trim(),
    amount:      parseFloat(amountInput.value),
    category:    categorySelect.value,
    date:        dateInput.value,
    // date: "2026-06-12" — ye sab se zaroori field hai daily view ke liye
    type:        type,
  };

  transactions.unshift(transaction);
  // Naya entry sabse upar (pehle) add karo

  saveToStorage(); // Turant save — data na jaye
  renderAll();
  clearForm();

  // Success message mein date bhi batao
  const dateLabel = transaction.date === getTodayStr()
    ? 'aaj'
    : formatDate(transaction.date);
  showToast(`✅ ${dateLabel} ka "${transaction.description}" add ho gaya!`);
}

function clearForm() {
  descriptionInput.value = '';
  amountInput.value = '';
  categorySelect.value = 'khana';
  dateInput.value = getTodayStr(); // Aaj ki date reset
  showError('');
  document.querySelector('input[value="expense"]').checked = true;
}


/* ===================================================
   SECTION 12: TRANSACTION DELETE KARNA
   =================================================== */
function deleteTransaction(id) {
  const entry = transactions.find(t => t.id === id);
  if (!entry) return;

  if (!confirm(`"${entry.description}" (${formatDate(entry.date)}) hatana chahte ho?`)) return;
  // Confirm popup mein date bhi dikhao — galti se delete na ho

  transactions = transactions.filter(t => t.id !== id);
  // Is id ko chhod kar baaki sab rakho

  saveToStorage();
  renderAll();
  showToast('🗑️ Entry delete ho gayi!');
}


/* ===================================================
   SECTION 13: FILTERED LIST NIKALNA — NAYA DATE FILTER

   Ab ek extra filter hai: currentView ke hisab se date filter
   Pehle type/category/search filter, phir date filter
   =================================================== */
function getFilteredTransactions() {
  let result = [...transactions];
  // Array ki copy — original change na ho

  // ---- DATE FILTER (NAYA) ----
  const dateFilter = getActiveDateFilter();
  /*
    dateFilter = "2026-06-12" ya null (sab)
    
    Agar 'all' tab selected hai toh null aayega
    → Sab transactions dikhao (koi date filter nahi)
    
    Agar 'today' selected hai toh aaj ki date aayegi
    → Sirf aaj ki entries dikhao
  */
  if (dateFilter !== null) {
    result = result.filter(t => t.date === dateFilter);
    /*
      Sirf woh transactions rakho jinki date match kare
      "2026-06-12" === "2026-06-12" → true (rakho)
      "2026-06-11" === "2026-06-12" → false (nikalo)
    */
  }

  // ---- SEARCH FILTER ----
  const query = searchInput.value.trim().toLowerCase();
  if (query) {
    result = result.filter(t =>
      t.description.toLowerCase().includes(query)
    );
  }

  // ---- TYPE FILTER ----
  const typeFilter = filterType.value;
  if (typeFilter !== 'all') {
    result = result.filter(t => t.type === typeFilter);
  }

  // ---- CATEGORY FILTER ----
  const catFilter = filterCategory.value;
  if (catFilter !== 'all') {
    result = result.filter(t => t.category === catFilter);
  }

  // ---- SORT ----
  const sort = sortOrder.value;
  if (sort === 'newest') result.sort((a,b) => new Date(b.date) - new Date(a.date));
  else if (sort === 'oldest') result.sort((a,b) => new Date(a.date) - new Date(b.date));
  else if (sort === 'highest') result.sort((a,b) => b.amount - a.amount);
  else if (sort === 'lowest')  result.sort((a,b) => a.amount - b.amount);

  return result;
}


/* ===================================================
   SECTION 14: SUMMARY UPDATE — NAYA DAILY VERSION

   Balance card sirf selected din ka dikhayega
   'all' selected ho toh puri history ka total
   =================================================== */
function updateSummary() {
  const dateFilter = getActiveDateFilter();
  /*
    Summary bhi filtered data par calculate hogi
    Aaj tab → Sirf aaj ki income/expense
    Kal tab  → Sirf kal ki income/expense
    Sab tab  → Puri history ka total
  */

  // Filtered transactions (sirf is view ke)
  const viewTransactions = dateFilter !== null
    ? transactions.filter(t => t.date === dateFilter)
    : transactions;
  // Ternary: Agar date filter hai toh filter karo, warna sab lo

  const income  = viewTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const expense = viewTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = income - expense;

  totalIncomeEl.textContent  = formatAmount(income);
  totalExpenseEl.textContent = formatAmount(expense);
  totalBalanceEl.textContent = formatAmount(balance);

  totalBalanceEl.style.color = balance < 0
    ? 'var(--accent-red)' : 'var(--accent-yellow)';
}


/* ===================================================
   SECTION 15: AMOUNT FORMAT
   =================================================== */
function formatAmount(num) {
  const abs = Math.abs(num);
  const formatted = abs.toLocaleString('en-IN', { maximumFractionDigits: 0 });
  return (num < 0 ? '-' : '') + '₹' + formatted;
}


/* ===================================================
   SECTION 16: LIST RENDER KARNA — NAYA DATE BADGE

   "Sab" tab mein har entry ke saath date badge dikhega
   Aaj/Kal tab mein date badge nahi (sab ek din ki hain)
   =================================================== */
function renderList() {
  const filtered = getFilteredTransactions();

  countBadge.textContent = `${filtered.length} entr${filtered.length === 1 ? 'y' : 'ies'}`;

  // Purani items hatao
  transactionList.querySelectorAll('.transaction-item').forEach(el => el.remove());

  if (filtered.length === 0) {
    emptyState.style.display = 'block';

    // Empty state mein context dikhao
    const dateFilter = getActiveDateFilter();
    const emptyText  = emptyState.querySelector('p');
    if (dateFilter) {
      emptyText.textContent = `${formatDate(dateFilter)} ko koi entry nahi!`;
      // "12 Jun 2026 ko koi entry nahi!"
    } else {
      emptyText.textContent = 'Abhi koi entry nahi!';
    }
    return;
  }

  emptyState.style.display = 'none';

  // Show date badge? Only 'all' ya 'custom' tab mein (jahan multiple dates ho sakti hain)
  const showDateBadge = (currentView === 'all' || currentView === 'custom');
  /*
    'today' tab: Sab entries aaj ki — date badge unnecessary
    'all' tab: Alag alag dates — badge helpful hai
  */

  filtered.forEach(t => {
    const li   = document.createElement('li');
    li.className = 'transaction-item';

    const icon = categoryIcons[t.category] || '📦';
    const sign = t.type === 'expense' ? '-' : '+';

    // Date badge sirf 'all'/'custom' view mein
    const dateBadgeHtml = showDateBadge
      ? `<span class="txn-date-badge">${formatDate(t.date)}</span>`
      : '';
    /*
      Ternary: showDateBadge true hai toh badge HTML banao, warna empty string
    */

    li.innerHTML = `
      <div class="txn-icon ${t.type}">${icon}</div>
      <div class="txn-details">
        <div class="txn-description">${escapeHtml(t.description)}</div>
        <div class="txn-meta">${formatDate(t.date)} &bull; ${t.category}</div>
      </div>
      ${dateBadgeHtml}
      <div class="txn-amount ${t.type}">${sign}${formatAmount(t.amount)}</div>
      <button class="btn-delete" data-id="${t.id}" title="Delete karo">✕</button>
    `;
    /*
      ${dateBadgeHtml}: Agar 'all' tab hai toh date badge insert hoga
      warna khaali string insert hoga (kuch nahi dikhega)
    */

    transactionList.appendChild(li);
  });
}

// XSS protection
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}


/* ===================================================
   SECTION 17: RENDER ALL
   List + Summary ek saath update karo
   =================================================== */
function renderAll() {
  renderList();
  updateSummary();
}


/* ===================================================
   SECTION 18: TOAST
   =================================================== */
let toastTimer = null;

function showToast(msg) {
  if (toastTimer) clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}


/* ===================================================
   SECTION 19: RESET
   =================================================== */
function resetAll() {
  if (!confirm('Sab data delete karna chahte ho? Ye wapis nahi aayega!')) return;
  transactions = [];
  saveToStorage();
  renderAll();
  showToast('🗑️ Sab data delete ho gaya!');
}


/* ===================================================
   SECTION 20: EXPORT — CSV
   Selected view ki entries export hongi
   =================================================== */
function exportCSV() {
  const data = getFilteredTransactions();

  if (data.length === 0) {
    showToast('⚠️ Export karne ke liye koi data nahi!');
    return;
  }

  const headers = ['Tarikh', 'Description', 'Category', 'Type', 'Amount (Rs)'];

  const rows = data.map(t => {
    const date   = formatDate(t.date);
    const desc   = `"${t.description.replace(/"/g, '""')}"`;
    const cat    = t.category;
    const type   = t.type === 'expense' ? 'Kharcha' : 'Aamdani';
    const amount = t.type === 'expense' ? -t.amount : t.amount;
    return [date, desc, cat, type, amount].join(',');
  });

  // Summary
  const dateFilter = getActiveDateFilter();
  const viewT = dateFilter ? transactions.filter(t => t.date === dateFilter) : transactions;
  const income  = viewT.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const expense = viewT.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);

  const summaryRows = [
    '',
    '"--- SUMMARY ---"',
    `"Kul Aamdani",,,,"${formatAmount(income)}"`,
    `"Kul Kharcha",,,,"${formatAmount(expense)}"`,
    `"Net Balance",,,,"${formatAmount(income - expense)}"`,
    `"Export Date",,,,"${new Date().toLocaleDateString('en-IN')}"`,
    dateFilter ? `"Din",,,,"${formatDate(dateFilter)}"` : '"View",,,,"Puri History"',
  ];

  const csvContent = [headers.join(','), ...rows, ...summaryRows].join('\n');

  downloadFile(csvContent, `kharcha-${getTodayString()}.csv`, 'text/csv;charset=utf-8;');
  showToast(`✅ CSV exported! ${data.length} entries`);
}


/* ===================================================
   SECTION 21: PRINT
   =================================================== */
function printReport() {
  const data = getFilteredTransactions();

  if (data.length === 0) { showToast('⚠️ Print karne ke liye koi data nahi!'); return; }

  const printHeader = document.getElementById('printHeader');
  const printSummary = document.getElementById('printSummary');

  const dateFilter = getActiveDateFilter();
  const dateLabel  = dateFilter ? formatDate(dateFilter) : 'Puri History';
  const now = new Date().toLocaleDateString('en-IN', { day:'2-digit', month:'long', year:'numeric' });

  const viewT = dateFilter ? transactions.filter(t => t.date === dateFilter) : transactions;
  const income  = viewT.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const expense = viewT.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);

  printHeader.innerHTML = `
    <h1 style="font-size:1.3rem;margin-bottom:4px">💰 Kharcha Tracker — ${dateLabel}</h1>
    <p style="font-size:0.82rem;color:#555">Print Date: ${now} &nbsp;|&nbsp; Entries: ${data.length}</p>
  `;

  printSummary.innerHTML = `
    <table>
      <tr><td>📈 Kul Aamdani</td><td style="color:green">${formatAmount(income)}</td></tr>
      <tr><td>📉 Kul Kharcha</td><td style="color:red">${formatAmount(expense)}</td></tr>
      <tr style="font-weight:bold;background:#f5f5f5">
        <td>💰 Net Balance</td>
        <td style="color:${income-expense>=0?'green':'red'}">${formatAmount(income-expense)}</td>
      </tr>
    </table>
  `;

  setTimeout(() => window.print(), 100);
  showToast('🖨️ Print dialog khul raha hai...');
}


/* ===================================================
   SECTION 22: JSON BACKUP / RESTORE
   =================================================== */
function exportJSON() {
  if (transactions.length === 0) { showToast('⚠️ Backup karne ke liye koi data nahi!'); return; }

  const backup = {
    version: '2.0',
    exportDate: new Date().toISOString(),
    totalEntries: transactions.length,
    transactions: transactions,
  };

  downloadFile(JSON.stringify(backup, null, 2), `kharcha-backup-${getTodayString()}.json`, 'application/json');
  showToast(`💾 Backup saved! ${transactions.length} entries`);
}

function restoreJSON() { restoreFileInput.click(); }

restoreFileInput.addEventListener('change', function(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (!file.name.endsWith('.json')) { showToast('❌ Sirf .json file select karo!'); return; }

  const reader = new FileReader();
  reader.readAsText(file);
  reader.onload = function(event) {
    try {
      const backup = JSON.parse(event.target.result);
      if (!backup.transactions || !Array.isArray(backup.transactions)) {
        showToast('❌ Invalid backup file!'); return;
      }
      if (!confirm(`${backup.transactions.length} transactions restore karein? Abhi ka data replace hoga!`)) {
        restoreFileInput.value = ''; return;
      }
      transactions = backup.transactions;
      saveToStorage();
      renderAll();
      showToast(`✅ ${transactions.length} transactions restore ho gaye!`);
    } catch {
      showToast('❌ File padhne mein error!');
    }
    restoreFileInput.value = '';
  };
});


/* ===================================================
   SECTION 23: FILE DOWNLOAD HELPER
   =================================================== */
function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url  = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}


/* ===================================================
   SECTION 24: EVENT LISTENERS
   =================================================== */

addBtn.addEventListener('click', addTransaction);
resetBtn.addEventListener('click', resetAll);

descriptionInput.addEventListener('keypress', e => { if (e.key==='Enter') addTransaction(); });
amountInput.addEventListener('keypress',      e => { if (e.key==='Enter') addTransaction(); });

searchInput.addEventListener('input', renderList);
filterType.addEventListener('change', renderList);
filterCategory.addEventListener('change', renderList);
sortOrder.addEventListener('change', renderList);

// Delete — event delegation
transactionList.addEventListener('click', function(e) {
  const btn = e.target.closest('.btn-delete');
  if (!btn) return;
  deleteTransaction(parseInt(btn.dataset.id));
});

exportCsvBtn.addEventListener('click', exportCSV);
printBtn.addEventListener('click', printReport);
exportJsonBtn.addEventListener('click', exportJSON);
restoreBtn.addEventListener('click', restoreJSON);


/* ===================================================
   SECTION 25: PAGE LOAD — INIT
   Pehli baar sab render karo
   =================================================== */
renderAll();
/*
  Ye line sab kuch shuru kar deti hai:
  → getFilteredTransactions() chalega
  → currentView = 'today' hai
  → Aaj ki date filter hogi
  → Aaj ki entries list mein aayengi
  → Balance cards mein aaj ka total aayega
  
  Kal wala data safe hai localStorage mein
  User "Kal" tab click kare toh woh aa jaayega
*/
