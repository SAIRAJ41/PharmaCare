import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { Logo, Icon } from '../components/Icons';
import { Modal, Field, ErrorAlert, useToast } from '../components/ui';
import { useStore } from './StoreContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPTY = { identifier: '', password: '', name: '', phone: '', email: '', confirm_password: '' };

// Client-side checks, matching the server rules
// (login only checks for empty fields, so no identifier format is treated as special)
function check(mode, v) {
  const e = {};
  if (mode === 'login') {
    if (!v.identifier.trim()) e.identifier = 'Phone number or email is required';
    if (!v.password) e.password = 'Password is required';
  } else {
    if (!v.name.trim()) e.name = 'Name is required';
    if (!/^\d{10}$/.test(v.phone)) e.phone = 'Enter a valid 10-digit phone number';
    if (v.email.trim() && !EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email';
    if (v.password.length < 6) e.password = 'Password must be at least 6 characters';
    else if (v.password !== v.confirm_password) e.confirm_password = 'Passwords do not match';
  }
  return e;
}

// One login for everyone (customer phone/email, or the admin username) + Register tab
function AuthModal() {
  const { loginAs, setAuthOpen } = useStore();
  const toast = useToast();
  const nav = useNavigate();
  const [mode, setMode] = useState('login');
  const [v, setV] = useState(EMPTY);
  const [err, setErr] = useState(null);
  const [fe, setFe] = useState({});

  const switchTo = (m) => { setMode(m); setErr(null); setFe({}); };
  const submit = async () => {
    const e = check(mode, v);
    setFe(e); setErr(null);
    if (Object.keys(e).length) return;
    const body = mode === 'login' ? { identifier: v.identifier.trim(), password: v.password }
      : { name: v.name, phone: v.phone, email: v.email, password: v.password, confirm_password: v.confirm_password };
    try {
      if (mode === 'login') {
        const r = await api('/auth/login', { method: 'POST', body });
        loginAs(r); setAuthOpen(false); // also logs out the other role
        if (r.role === 'admin') { toast('Welcome, Pharmacist'); nav('/admin'); }
        else toast(`Welcome, ${r.customer.name.split(' ')[0]}`);
      } else {
        const r = await api('/store/register', { method: 'POST', body });
        loginAs({ role: 'customer', token: r.token, customer: r.user }); setAuthOpen(false);
        toast(`${r.message}. Welcome, ${r.user.name.split(' ')[0]}`);
      }
    } catch (x) {
      setErr(x); setFe(x.fields || {});
      // counter customer without a password -> prefill the register tab with their phone
      if (x.status === 403) {
        const id = v.identifier.trim();
        setMode('register'); setV({ ...v, phone: /^\d{10}$/.test(id) ? id : v.phone, password: '' });
      }
    }
  };

  // input bound to v[key], with error styling and Enter-to-submit
  const inp = (key, props = {}) => (
    <input className={`input ${fe[key] ? 'err' : ''}`} value={v[key]} onKeyDown={(e) => e.key === 'Enter' && submit()}
      onChange={(e) => setV({ ...v, [key]: key === 'phone' ? e.target.value.replace(/\D/g, '') : e.target.value })} {...props} />
  );

  return (
    <Modal title={mode === 'login' ? 'Log in to PharmaCare' : 'Create your account'} onClose={() => setAuthOpen(false)}
      footer={<button className="btn btn-primary btn-block" onClick={submit}>{mode === 'login' ? 'Log in' : 'Register & continue'}</button>}>
      <div className="pay-opts" style={{ marginBottom: 16 }}>
        {[['login', 'Login'], ['register', 'Register']].map(([m, label]) => (
          <label key={m} className={mode === m ? 'on' : ''}><input type="radio" checked={mode === m} onChange={() => switchTo(m)} />{label}</label>
        ))}
      </div>
      <ErrorAlert error={err} />
      <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
        {mode === 'login' ? <>
          <Field label="Phone number or email" required error={fe.identifier}>{inp('identifier', { placeholder: 'Phone number or email', autoFocus: true })}</Field>
          <Field label="Password" required error={fe.password}>{inp('password', { type: 'password' })}</Field>
        </> : <>
          <Field label="Full name" required error={fe.name}>{inp('name', { autoFocus: true })}</Field>
          <Field label="Phone number" required error={fe.phone}>{inp('phone', { maxLength: 10, placeholder: '10-digit mobile number' })}</Field>
          <Field label="Email" error={fe.email}>{inp('email', { placeholder: 'Optional' })}</Field>
          <Field label="Password" required error={fe.password}>{inp('password', { type: 'password', placeholder: 'At least 6 characters' })}</Field>
          <Field label="Confirm password" required error={fe.confirm_password}>{inp('confirm_password', { type: 'password' })}</Field>
        </>}
      </div>
      <p className="muted" style={{ marginBottom: 0 }}>
        {mode === 'login' ? 'Demo: 9876500001 or rahul.naik@gmail.com · password pass123'
          : 'Already shop at our counter? Register with the same phone to activate your online account.'}
      </p>
    </Modal>
  );
}

// "Hello, <name>" button with a small dropdown; closes on outside click
function UserMenu({ name, items }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  return (
    <div className="dropdown" ref={ref}>
      <button onClick={() => setOpen(!open)}><Icon.user /> Hello, {name} <span style={{ fontSize: 11 }}>▾</span></button>
      {open && (
        <div className="dropdown-menu">
          {items.map(([label, onClick]) => <button key={label} onClick={() => { setOpen(false); onClick(); }}>{label}</button>)}
        </div>
      )}
    </div>
  );
}

export default function StoreLayout() {
  const { count, user, isAdmin, logout, authOpen, setAuthOpen } = useStore();
  const [cats, setCats] = useState([]);
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  useEffect(() => { api('/store/categories').then(setCats).catch(() => {}); }, []);
  const activeCat = params.get('cat');

  // /?login=1 (sent here from a blocked /admin URL): admin already in -> /admin, else open the login modal
  useEffect(() => {
    if (params.get('login') !== '1') return;
    if (isAdmin) return nav('/admin', { replace: true });
    setAuthOpen(true);
    const next = new URLSearchParams(params); next.delete('login');
    setParams(next, { replace: true });
  }, [params, isAdmin]);

  const signOut = () => { logout(); nav('/'); };

  return (
    <>
      <header className="topbar">
        <Link to="/"><Logo /></Link>
        <div className="divider-v" />
        <div className="loc"><small>Pickup from</small><b>Farmagudi, Ponda <Icon.right style={{ verticalAlign: -3 }} /></b></div>
        <div className="top-actions">
          {isAdmin ? <UserMenu name="Pharmacist" items={[['Admin Panel', () => nav('/admin')], ['Logout', signOut]]} />
            : user ? <UserMenu name={user.name.split(' ')[0]} items={[['My Orders', () => nav('/orders')], ['Logout', signOut]]} />
            : <button onClick={() => setAuthOpen(true)}><Icon.user /> Login / Register</button>}
          <Link to="/orders"><Icon.bag /> Orders</Link>
          <Link to="/cart"><Icon.cart /> Cart {count > 0 && <span className="cart-count">{count}</span>}</Link>
        </div>
      </header>
      <nav className="catnav">
        <NavLink to="/" end className={() => (!activeCat && location.pathname === '/' ? 'active' : '')}>All Medicines</NavLink>
        {cats.map((c) => (
          <Link key={c.category} to={`/?cat=${encodeURIComponent(c.category)}#products`} className={activeCat === c.category ? 'active' : ''}>{c.category}</Link>
        ))}
      </nav>
      <Outlet />
      <footer className="footer">
        <span>© {new Date().getFullYear()} PharmaCare · Pharmacy Management System · DBMS Project</span>
        <span>Medicines are dispensed only against valid prescriptions where required.</span>
      </footer>
      {authOpen && <AuthModal />}
    </>
  );
}
