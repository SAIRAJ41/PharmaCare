// Small fetch wrapper: throws an Error carrying the server's message, field errors and SQL code
export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch('/api' + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error('Cannot reach server. Is the API running on port 5000?'), {});
  }
  const data = await res.json().catch(() => ({}));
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
