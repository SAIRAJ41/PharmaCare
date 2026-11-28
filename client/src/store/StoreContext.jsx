import { createContext, useContext, useEffect, useState } from 'react';
import { getAdmin, setAdmin } from '../api';

// Cart + login state (customer session { token, user } or admin token), persisted in localStorage (guarded: storage can be unavailable)
const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

export function StoreProvider({ children }) {
  const [cart, setCart] = useState(() => load('pc_cart', []));       // [{...medicine, qty}]
  const [session, setSessionState] = useState(() => { const s = load('pc_user', null); return s?.token ? s : null; });
  // write storage immediately (not in an effect) so the very next api() call already sends the new token
  const setSession = (s) => { save('pc_user', s); setSessionState(s); };
  const [isAdmin, setIsAdmin] = useState(() => !!getAdmin());
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => save('pc_cart', cart), [cart]);
  const user = session?.user || null;

  // One session at a time: logging in as one role logs out the other
  const loginAs = (r) => {
    if (r.role === 'admin') { setAdmin(r.token); setIsAdmin(true); setSession(null); }
    else { setAdmin(null); setIsAdmin(false); setSession({ token: r.token, user: r.customer }); }
  };
  const logout = () => { setAdmin(null); setIsAdmin(false); setSession(null); };

  const setQty = (med, qty) => setCart((c) => {
    const q = Math.max(0, Math.min(qty, med.total_stock));
    const rest = c.filter((i) => i.medicine_id !== med.medicine_id);
    return q ? [...rest, { ...med, qty: q }].sort((a, b) => a.name.localeCompare(b.name)) : rest;
  });
  const qtyOf = (id) => cart.find((i) => i.medicine_id === id)?.qty || 0;
  const count = cart.reduce((s, i) => s + i.qty, 0);

  return (
    <Ctx.Provider value={{ cart, setCart, setQty, qtyOf, count, user, isAdmin, loginAs, logout, authOpen, setAuthOpen }}>
      {children}
    </Ctx.Provider>
  );
}
