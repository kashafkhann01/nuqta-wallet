// ==== Configuration ====
// Change this if your backend runs on a different port/host.
const API_BASE_URL = 'http://192.168.1.27:5000/api';

// ==== Token / user storage ====
const Auth = {
  getToken() { return localStorage.getItem('wallet_token'); },
  getUser() {
    const raw = localStorage.getItem('wallet_user');
    return raw ? JSON.parse(raw) : null;
  },
  setSession(token, user) {
    localStorage.setItem('wallet_token', token);
    localStorage.setItem('wallet_user', JSON.stringify(user));
  },
  clearSession() {
    localStorage.removeItem('wallet_token');
    localStorage.removeItem('wallet_user');
  },
  isLoggedIn() { return !!this.getToken(); },
  requireAuth(role) {
    const user = this.getUser();
    if (!this.isLoggedIn() || !user) {
      window.location.href = 'index.html';
      return null;
    }
    if (role && user.role !== role) {
      // wrong dashboard for this role -> send them to the right one
      window.location.href = user.role === 'ADMIN' ? 'admin.html' : 'dashboard.html';
      return null;
    }
    return user;
  }
};

// ==== Core request helper ====
async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = Auth.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
  } catch (networkErr) {
    throw new Error('Could not reach the server. Is the backend running on ' + API_BASE_URL + '?');
  }

  let json;
  try {
    json = await response.json();
  } catch {
    json = {};
  }

  if (!response.ok) {
    const message = json.error || `Request failed (${response.status})`;
    if (response.status === 401 && auth) {
      Auth.clearSession();
      window.location.href = 'index.html';
    }
    throw new Error(message);
  }

  return json;
}

// ==== Endpoint helpers ====
const Api = {
  signup: (data) => apiRequest('/auth/signup', { method: 'POST', body: data, auth: false }),
  login: (data) => apiRequest('/auth/login', { method: 'POST', body: data, auth: false }),

  createWallet: (currency) => apiRequest('/wallet', { method: 'POST', body: { currency } }),
  listWallets: () => apiRequest('/wallet'),
  getWallet: (id) => apiRequest(`/wallet/${id}`),
  deposit: (id, amount) => apiRequest(`/wallet/${id}/deposit`, { method: 'POST', body: { amount } }),
  withdraw: (id, amount) => apiRequest(`/wallet/${id}/withdraw`, { method: 'POST', body: { amount } }),
  transfer: (id, payload) => apiRequest(`/wallet/${id}/transfer`, { method: 'POST', body: payload }),

  walletTransactions: (walletId, query = '') => apiRequest(`/transactions/wallet/${walletId}${query}`),

  adminUsers: (query = '') => apiRequest(`/admin/users${query}`),
  adminWallets: (query = '') => apiRequest(`/admin/wallets${query}`),
  adminTransactions: (query = '') => apiRequest(`/admin/transactions${query}`),
  adminFreeze: (id) => apiRequest(`/admin/wallets/${id}/freeze`, { method: 'POST' }),
  adminUnfreeze: (id) => apiRequest(`/admin/wallets/${id}/unfreeze`, { method: 'POST' }),
  adminAdjustBalance: (id, payload) => apiRequest(`/admin/wallets/${id}/adjust-balance`, { method: 'POST', body: payload })
};

// ==== Toast ====
function toast(message, type = 'success') {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    document.body.appendChild(root);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${type === 'error' ? 'error' : 'success'}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

// ==== Small formatting helpers ====
function formatMoney(amount, currency = '') {
  const num = Number(amount);
  return `${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${currency ? ' ' + currency : ''}`;
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' · ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function shortId(id) {
  if (!id) return '—';
  return id.slice(0, 8) + '…';
}

function initials(name) {
  if (!name) return '?';
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}
