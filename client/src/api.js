// Login tokens in localStorage (guarded: storage can be unavailable)
// pc_admin = admin token string, pc_user = { token, user } for the customer
export const getAdmin = () => { try { return localStorage.getItem('pc_admin'); } catch { return null; } };
export const setAdmin = (t) => { try { t ? localStorage.setItem('pc_admin', t) : localStorage.removeItem('pc_admin'); } catch { /* ignore */ } };
const customerToken = () => { try { return JSON.parse(localStorage.getItem('pc_user'))?.token; } catch { return null; } };

// Small fetch wrapper: throws an Error carrying the server's message, field errors and SQL code
export async function api(path, { method = 'GET', body } = {}) {
  const isStore = path.startsWith('/store/');
  const token = isStore ? customerToken() : getAdmin(); // customer token for /store/*, admin token otherwise
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch('/api' + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw Object.assign(new Error('Cannot reach server. Is the API running on port 5000?'), {});
  }
  const data = await res.json().catch(() => ({}));
  // admin session expired / missing -> store with the login modal open
  // (not for /auth/*: a wrong password there is shown inside the modal)
  if (res.status === 401 && !isStore && !path.startsWith('/auth/')) {
    setAdmin(null);
    location.assign('/?login=1');
  }
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.fields = data.fields || {};
    err.sqlCode = data.sqlCode;
    err.status = res.status;
    throw err;
  }
  return data;
}

// Build a ?query string from an object, skipping empty values
export const qs = (o) => {
  const p = Object.entries(o).filter(([, v]) => v !== '' && v !== undefined && v !== null);
  return p.length ? '?' + new URLSearchParams(p).toString() : '';
};

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtDate = (d) => (d ? new Date(d.replace(' ', 'T')).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '\u00a0') : '—');
export const today = () => new Date().toISOString().slice(0, 10);
