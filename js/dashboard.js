const user = Auth.requireAuth('CUSTOMER');
let wallets = [];
let currentTxPage = 1;

document.getElementById('user-name').textContent = user.name;
document.getElementById('user-avatar').textContent = initials(user.name);

// ==== Sidebar / nav ====
function toggleSidebar(force) {
  const sb = document.getElementById('sidebar');
  const ov = document.getElementById('sidebar-overlay');
  const show = force !== undefined ? force : !sb.classList.contains('open');
  sb.classList.toggle('open', show);
  ov.classList.toggle('show', show);
}

document.querySelectorAll('.nav-link').forEach(btn => {
  btn.addEventListener('click', () => showView(btn.dataset.view));
});

function showView(view) {
  document.querySelectorAll('.nav-link').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  document.getElementById('view-overview').style.display = view === 'overview' ? 'block' : 'none';
  document.getElementById('view-transactions').style.display = view === 'transactions' ? 'block' : 'none';
  document.getElementById('page-title').textContent = view === 'overview' ? 'Overview' : 'Transactions';
  toggleSidebar(false);
  if (view === 'transactions') loadTransactions(1);
}

function logout() {
  Auth.clearSession();
  window.location.href = 'index.html';
}

// ==== Modals ====
function openModal(id) {
  document.getElementById(id).classList.add('show');
  populateWalletSelects();
}
function closeModal(id) {
  document.getElementById(id).classList.remove('show');
  document.getElementById(id).querySelectorAll('.alert-danger, .alert-success').forEach(a => a.remove());
}
document.querySelectorAll('.modal-overlay').forEach(ov => {
  ov.addEventListener('click', (e) => { if (e.target === ov) closeModal(ov.id); });
});

// ==== Load wallets ====
async function loadWallets() {
  try {
    const res = await Api.listWallets();
    wallets = res.data;
    renderWallets();
    populateWalletSelects();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function renderWallets() {
  const row = document.getElementById('wallets-row');
  const themeClasses = ['theme-0', 'theme-1', 'theme-2'];

  row.innerHTML = wallets.map((w, i) => `
    <div class="wallet-card ${themeClasses[i % 3]} ${w.status === 'FROZEN' ? 'frozen' : ''}">
      <div class="wc-top">
        <span>${w.currency} Wallet</span>
        <span class="wc-badge">${w.status}</span>
      </div>
      <div>
        <div class="wc-balance-label">Available balance</div>
        <div class="wc-balance">${formatMoney(w.balance)}</div>
      </div>
      <div class="wc-bottom">
        <span class="wc-id">${shortId(w.id)}</span>
        <button class="btn btn-sm" style="background:rgba(255,255,255,0.18); color:#fff;" onclick="copyWalletId('${w.id}', this)">Copy ID</button>
      </div>
    </div>
  `).join('') + `
    <div class="add-wallet-card" onclick="openModal('modal-create-wallet')">
      <span style="font-size:22px;">+</span>
      <span>Create new wallet</span>
    </div>
  `;

  document.getElementById('action-bar').style.display = wallets.length ? 'flex' : 'none';
}

function copyWalletId(id, btn) {
  navigator.clipboard.writeText(id).then(() => {
    const original = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = original; }, 1500);
  });
}

function populateWalletSelects() {
  const options = wallets.map(w => `<option value="${w.id}">${w.currency} — ${formatMoney(w.balance)} (${shortId(w.id)})</option>`).join('');
  ['dep-wallet', 'wd-wallet', 'tr-wallet'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = options || '<option value="">No wallets yet</option>';
  });

  const filterEl = document.getElementById('filter-wallet');
  if (filterEl) {
    filterEl.innerHTML = wallets.map(w => `<option value="${w.id}">${w.currency} Wallet (${shortId(w.id)})</option>`).join('');
  }
}

// ==== Create wallet ====
document.getElementById('form-create-wallet').addEventListener('submit', async (e) => {
  e.preventDefault();
  const currency = document.getElementById('cw-currency').value;
  try {
    await Api.createWallet(currency);
    toast('Wallet created successfully.');
    closeModal('modal-create-wallet');
    await loadWallets();
  } catch (err) {
    document.getElementById('alert-create-wallet').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
});

// ==== Deposit ====
document.getElementById('form-deposit').addEventListener('submit', async (e) => {
  e.preventDefault();
  const walletId = document.getElementById('dep-wallet').value;
  const amount = document.getElementById('dep-amount').value;
  try {
    await Api.deposit(walletId, Number(amount));
    toast('Deposit successful.');
    closeModal('modal-deposit');
    document.getElementById('form-deposit').reset();
    await loadWallets();
    await loadRecentTransactions();
  } catch (err) {
    document.getElementById('alert-deposit').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
});

// ==== Withdraw ====
document.getElementById('form-withdraw').addEventListener('submit', async (e) => {
  e.preventDefault();
  const walletId = document.getElementById('wd-wallet').value;
  const amount = document.getElementById('wd-amount').value;
  try {
    await Api.withdraw(walletId, Number(amount));
    toast('Withdrawal successful.');
    closeModal('modal-withdraw');
    document.getElementById('form-withdraw').reset();
    await loadWallets();
    await loadRecentTransactions();
  } catch (err) {
    document.getElementById('alert-withdraw').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
});

// ==== Transfer ====
document.getElementById('form-transfer').addEventListener('submit', async (e) => {
  e.preventDefault();
  const walletId = document.getElementById('tr-wallet').value;
  const recipient_wallet_id = document.getElementById('tr-recipient').value.trim();
  const amount = document.getElementById('tr-amount').value;
  const description = document.getElementById('tr-description').value.trim();
  try {
    await Api.transfer(walletId, { recipient_wallet_id, amount: Number(amount), description });
    toast('Transfer sent successfully.');
    closeModal('modal-transfer');
    document.getElementById('form-transfer').reset();
    await loadWallets();
    await loadRecentTransactions();
  } catch (err) {
    document.getElementById('alert-transfer').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
});

// ==== Transactions ====
function txRow(tx, walletId) {
  const isIncoming = tx.destination_wallet_id === walletId && tx.type !== 'WITHDRAWAL';
  const sign = tx.type === 'DEPOSIT' || (tx.type === 'TRANSFER' && isIncoming) ? '+' : '-';
  const amountClass = sign === '+' ? 'amount-in' : 'amount-out';
  const statusClass = tx.status === 'COMPLETED' ? 'badge-success' : tx.status === 'FAILED' ? 'badge-danger' : 'badge-warn';

  return `
    <tr>
      <td class="mono">${tx.reference}</td>
      <td>${tx.type}</td>
      <td class="${amountClass}">${sign}${formatMoney(tx.amount, tx.currency)}</td>
      <td><span class="badge ${statusClass}">${tx.status}</span></td>
      <td>${tx.description || '—'}</td>
      <td>${formatDate(tx.createdAt)}</td>
    </tr>`;
}

async function loadRecentTransactions() {
  if (!wallets.length) {
    document.getElementById('recent-tx-empty').innerHTML = emptyState('No wallets yet — create one to get started.');
    return;
  }
  try {
    const res = await Api.walletTransactions(wallets[0].id, '?limit=5');
    const body = document.getElementById('recent-tx-body');
    const empty = document.getElementById('recent-tx-empty');
    if (!res.data.length) {
      body.innerHTML = '';
      empty.innerHTML = emptyState('No transactions yet.');
    } else {
      empty.innerHTML = '';
      body.innerHTML = res.data.map(tx => `
        <tr>
          <td class="mono">${tx.reference}</td>
          <td>${tx.type}</td>
          <td>${formatMoney(tx.amount, tx.currency)}</td>
          <td><span class="badge ${tx.status === 'COMPLETED' ? 'badge-success' : 'badge-warn'}">${tx.status}</span></td>
          <td>${formatDate(tx.createdAt)}</td>
        </tr>`).join('');
    }
  } catch (err) {
    toast(err.message, 'error');
  }
}

function emptyState(msg) {
  return `<div class="empty-state"><div class="es-icon">📭</div>${msg}</div>`;
}

async function loadTransactions(page) {
  currentTxPage = page;
  const walletId = document.getElementById('filter-wallet').value;
  if (!walletId) return;

  const params = new URLSearchParams({ page, limit: 10 });
  const type = document.getElementById('filter-type').value;
  const status = document.getElementById('filter-status').value;
  const reference = document.getElementById('filter-reference').value.trim();
  if (type) params.set('type', type);
  if (status) params.set('status', status);
  if (reference) params.set('reference', reference);

  try {
    const res = await Api.walletTransactions(walletId, '?' + params.toString());
    const body = document.getElementById('all-tx-body');
    const empty = document.getElementById('all-tx-empty');

    if (!res.data.length) {
      body.innerHTML = '';
      empty.innerHTML = emptyState('No transactions match your filters.');
    } else {
      empty.innerHTML = '';
      body.innerHTML = res.data.map(tx => txRow(tx, walletId)).join('');
    }

    const p = res.pagination;
    document.getElementById('tx-pagination').innerHTML = `
      <span>Page ${p.page} of ${p.totalPages || 1} · ${p.total} total</span>
      <span class="pg-btns">
        <button class="btn btn-outline btn-sm" ${p.page <= 1 ? 'disabled' : ''} onclick="loadTransactions(${p.page - 1})">← Prev</button>
        <button class="btn btn-outline btn-sm" ${p.page >= p.totalPages ? 'disabled' : ''} onclick="loadTransactions(${p.page + 1})">Next →</button>
      </span>`;
  } catch (err) {
    toast(err.message, 'error');
  }
}

document.getElementById('filter-wallet').addEventListener('change', () => loadTransactions(1));

// ==== Init ====
(async function init() {
  await loadWallets();
  await loadRecentTransactions();
})();
