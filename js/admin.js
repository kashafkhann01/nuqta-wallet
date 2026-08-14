const user = Auth.requireAuth('ADMIN');

document.getElementById('user-name').textContent = user.name;
document.getElementById('user-avatar').textContent = initials(user.name);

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
  ['wallets', 'users', 'transactions'].forEach(v => {
    document.getElementById('view-' + v).style.display = v === view ? 'block' : 'none';
  });
  const titles = { wallets: 'Wallets', users: 'Users', transactions: 'Transactions' };
  document.getElementById('page-title').textContent = titles[view];
  toggleSidebar(false);

  if (view === 'wallets') loadWallets(1);
  if (view === 'users') loadUsers(1);
  if (view === 'transactions') loadAdminTransactions(1);
}

function logout() {
  Auth.clearSession();
  window.location.href = 'index.html';
}

function openModal(id) { document.getElementById(id).classList.add('show'); }
function closeModal(id) {
  document.getElementById(id).classList.remove('show');
  document.getElementById(id).querySelectorAll('.alert-danger').forEach(a => a.remove());
}
document.querySelectorAll('.modal-overlay').forEach(ov => {
  ov.addEventListener('click', (e) => { if (e.target === ov) closeModal(ov.id); });
});

function emptyState(msg) {
  return `<div class="empty-state"><div class="es-icon">📭</div>${msg}</div>`;
}

// ==== Stats ====
async function loadStats() {
  try {
    const [usersRes, walletsRes] = await Promise.all([
      Api.adminUsers('?limit=1'),
      Api.adminWallets('?limit=1000')
    ]);
    const allWallets = walletsRes.data;
    document.getElementById('stat-users').textContent = usersRes.pagination.total;
    document.getElementById('stat-wallets').textContent = walletsRes.pagination.total;
    document.getElementById('stat-active').textContent = allWallets.filter(w => w.status === 'ACTIVE').length;
    document.getElementById('stat-frozen').textContent = allWallets.filter(w => w.status === 'FROZEN').length;
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ==== Wallets ====
async function loadWallets(page) {
  const status = document.getElementById('wallet-status-filter').value;
  const params = new URLSearchParams({ page, limit: 10 });
  if (status) params.set('status', status);

  try {
    const res = await Api.adminWallets('?' + params.toString());
    const body = document.getElementById('wallets-body');
    const empty = document.getElementById('wallets-empty');

    if (!res.data.length) {
      body.innerHTML = '';
      empty.innerHTML = emptyState('No wallets found.');
    } else {
      empty.innerHTML = '';
      body.innerHTML = res.data.map(w => `
        <tr>
          <td class="mono">${shortId(w.id)}</td>
          <td class="mono">${shortId(w.user_id)}</td>
          <td>${w.currency}</td>
          <td>${formatMoney(w.balance)}</td>
          <td><span class="badge ${w.status === 'ACTIVE' ? 'badge-success' : w.status === 'FROZEN' ? 'badge-warn' : 'badge-neutral'}">${w.status}</span></td>
          <td>
            ${w.status === 'FROZEN'
              ? `<button class="btn btn-outline btn-sm" onclick="unfreeze('${w.id}')">Unfreeze</button>`
              : `<button class="btn btn-outline btn-sm" onclick="freeze('${w.id}')">Freeze</button>`}
            <button class="btn btn-indigo btn-sm" onclick="openAdjustModal('${w.id}')">Adjust</button>
          </td>
        </tr>`).join('');
    }

    const p = res.pagination;
    document.getElementById('wallets-pagination').innerHTML = `
      <span>Page ${p.page} of ${p.totalPages || 1} · ${p.total} total</span>
      <span class="pg-btns">
        <button class="btn btn-outline btn-sm" ${p.page <= 1 ? 'disabled' : ''} onclick="loadWallets(${p.page - 1})">← Prev</button>
        <button class="btn btn-outline btn-sm" ${p.page >= p.totalPages ? 'disabled' : ''} onclick="loadWallets(${p.page + 1})">Next →</button>
      </span>`;
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function freeze(walletId) {
  try {
    await Api.adminFreeze(walletId);
    toast('Wallet frozen.');
    loadWallets(1);
    loadStats();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function unfreeze(walletId) {
  try {
    await Api.adminUnfreeze(walletId);
    toast('Wallet unfrozen.');
    loadWallets(1);
    loadStats();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function openAdjustModal(walletId) {
  document.getElementById('adj-wallet-id').value = walletId;
  document.getElementById('form-adjust').reset();
  document.getElementById('adj-wallet-id').value = walletId;
  openModal('modal-adjust');
}

document.getElementById('form-adjust').addEventListener('submit', async (e) => {
  e.preventDefault();
  const walletId = document.getElementById('adj-wallet-id').value;
  const amount = Number(document.getElementById('adj-amount').value);
  const reason = document.getElementById('adj-reason').value.trim();
  try {
    await Api.adminAdjustBalance(walletId, { amount, reason });
    toast('Balance adjusted successfully.');
    closeModal('modal-adjust');
    loadWallets(1);
    loadStats();
  } catch (err) {
    document.getElementById('alert-adjust').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
});

// ==== Users ====
async function loadUsers(page) {
  try {
    const res = await Api.adminUsers(`?page=${page}&limit=10`);
    const body = document.getElementById('users-body');
    const empty = document.getElementById('users-empty');

    if (!res.data.length) {
      body.innerHTML = '';
      empty.innerHTML = emptyState('No users found.');
    } else {
      empty.innerHTML = '';
      body.innerHTML = res.data.map(u => `
        <tr>
          <td>${u.name}</td>
          <td>${u.email}</td>
          <td><span class="badge ${u.role === 'ADMIN' ? 'badge-warn' : 'badge-neutral'}">${u.role}</span></td>
          <td><span class="badge ${u.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}">${u.status}</span></td>
          <td>${formatDate(u.created_at || u.createdAt)}</td>
        </tr>`).join('');
    }

    const p = res.pagination;
    document.getElementById('users-pagination').innerHTML = `
      <span>Page ${p.page} of ${p.totalPages || 1} · ${p.total} total</span>
      <span class="pg-btns">
        <button class="btn btn-outline btn-sm" ${p.page <= 1 ? 'disabled' : ''} onclick="loadUsers(${p.page - 1})">← Prev</button>
        <button class="btn btn-outline btn-sm" ${p.page >= p.totalPages ? 'disabled' : ''} onclick="loadUsers(${p.page + 1})">Next →</button>
      </span>`;
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ==== Transactions ====
async function loadAdminTransactions(page) {
  const type = document.getElementById('admin-tx-type').value;
  const status = document.getElementById('admin-tx-status').value;
  const params = new URLSearchParams({ page, limit: 10 });
  if (type) params.set('type', type);
  if (status) params.set('status', status);

  try {
    const res = await Api.adminTransactions('?' + params.toString());
    const body = document.getElementById('admin-tx-body');
    const empty = document.getElementById('admin-tx-empty');

    if (!res.data.length) {
      body.innerHTML = '';
      empty.innerHTML = emptyState('No transactions found.');
    } else {
      empty.innerHTML = '';
      body.innerHTML = res.data.map(tx => `
        <tr>
          <td class="mono">${tx.reference}</td>
          <td>${tx.type}</td>
          <td>${formatMoney(tx.amount, tx.currency)}</td>
          <td><span class="badge ${tx.status === 'COMPLETED' ? 'badge-success' : tx.status === 'FAILED' ? 'badge-danger' : 'badge-warn'}">${tx.status}</span></td>
          <td>${tx.description || '—'}</td>
          <td>${formatDate(tx.createdAt)}</td>
        </tr>`).join('');
    }

    const p = res.pagination;
    document.getElementById('admin-tx-pagination').innerHTML = `
      <span>Page ${p.page} of ${p.totalPages || 1} · ${p.total} total</span>
      <span class="pg-btns">
        <button class="btn btn-outline btn-sm" ${p.page <= 1 ? 'disabled' : ''} onclick="loadAdminTransactions(${p.page - 1})">← Prev</button>
        <button class="btn btn-outline btn-sm" ${p.page >= p.totalPages ? 'disabled' : ''} onclick="loadAdminTransactions(${p.page + 1})">Next →</button>
      </span>`;
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ==== Init ====
(async function init() {
  await loadStats();
  await loadWallets(1);
})();
