import { createContext, useContext, useEffect, useState } from 'react';

// Cart + logged-in customer, persisted in localStorage (guarded: storage can be unavailable)
const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

export function StoreProvider({ children }) {
  const [cart, setCart] = useState(() => load('pc_cart', []));       // [{...medicine, qty}]
  const [user, setUser] = useState(() => load('pc_user', null));
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => save('pc_cart', cart), [cart]);
  useEffect(() => save('pc_user', user), [user]);

  const setQty = (med, qty) => setCart((c) => {
    const q = Math.max(0, Math.min(qty, med.total_stock));
    const rest = c.filter((i) => i.medicine_id !== med.medicine_id);
    return q ? [...rest, { ...med, qty: q }].sort((a, b) => a.name.localeCompare(b.name)) : rest;
  });
  const qtyOf = (id) => cart.find((i) => i.medicine_id === id)?.qty || 0;
  const count = cart.reduce((s, i) => s + i.qty, 0);

  return (
    <Ctx.Provider value={{ cart, setCart, setQty, qtyOf, count, user, setUser, authOpen, setAuthOpen }}>
      {children}
    </Ctx.Provider>
  );
}
