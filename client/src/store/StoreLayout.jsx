import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { Logo, Icon } from '../components/Icons';
import { Modal, Field, ErrorAlert, useToast } from '../components/ui';
import { useStore } from './StoreContext';

// Phone-number login / quick registration
function AuthModal() {
  const { setUser, setAuthOpen } = useStore();
  const toast = useToast();
  const [mode, setMode] = useState('login');
  const [v, setV] = useState({ phone: '', name: '', email: '' });
  const [err, setErr] = useState(null);
  const [fe, setFe] = useState({});

  const submit = async () => {
    const e = {};
    if (!/^\d{10}$/.test(v.phone)) e.phone = 'Enter a valid 10-digit phone number';
    if (mode === 'register' && !v.name.trim()) e.name = 'Name is required';
    if (mode === 'register' && v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = 'Enter a valid email';
    setFe(e); setErr(null);
    if (Object.keys(e).length) return;
    try {
      const u = await api('/store/' + mode, { method: 'POST', body: v });
      setUser(u); setAuthOpen(false); toast(`Welcome, ${u.name.split(' ')[0]}!`);
    } catch (x) {
      setErr(x);
      if (x.status === 404) setMode('register');
    }
  };

  return (
    <Modal title={mode === 'login' ? 'Log in with your phone' : 'Create your account'} onClose={() => setAuthOpen(false)}
      footer={<button className="btn btn-primary btn-block" onClick={submit}>{mode === 'login' ? 'Continue' : 'Register & continue'}</button>}>
      <ErrorAlert error={err} />
      <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
        <Field label="Phone number" required error={fe.phone}>
          <input className={`input ${fe.phone ? 'err' : ''}`} maxLength={10} placeholder="10-digit mobile number" value={v.phone}
            onChange={(e) => setV({ ...v, phone: e.target.value.replace(/\D/g, '') })} onKeyDown={(e) => e.key === 'Enter' && submit()} />
        </Field>
        {mode === 'register' && <>
          <Field label="Full name" required error={fe.name}><input className={`input ${fe.name ? 'err' : ''}`} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
          <Field label="Email" error={fe.email}><input className={`input ${fe.email ? 'err' : ''}`} value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></Field>
        </>}
      </div>
      <p className="muted" style={{ marginBottom: 0 }}>
        {mode === 'login' ? <>New here? <a style={{ color: 'var(--teal)', fontWeight: 600, cursor: 'pointer' }} onClick={() => setMode('register')}>Create an account</a></>
          : <>Already registered? <a style={{ color: 'var(--teal)', fontWeight: 600, cursor: 'pointer' }} onClick={() => setMode('login')}>Log in</a></>}
        <br />Demo login: 9876500001
      </p>
    </Modal>
  );
}

export default function StoreLayout() {
  const { count, user, setUser, authOpen, setAuthOpen } = useStore();
  const [cats, setCats] = useState([]);
  const [params] = useSearchParams();
  const nav = useNavigate();
  useEffect(() => { api('/store/categories').then(setCats).catch(() => {}); }, []);
  const activeCat = params.get('cat');

  return (
    <>
      <header className="topbar">
        <Link to="/"><Logo /></Link>
        <div className="divider-v" />
        <div className="loc"><small>Pickup from</small><b>Farmagudi, Ponda <Icon.right style={{ verticalAlign: -3 }} /></b></div>
        <div className="top-actions">
          {user ? (
            <button onClick={() => { setUser(null); nav('/'); }} title="Log out"><Icon.user /> Hello, {user.name.split(' ')[0]} <Icon.logout /></button>
          ) : (
            <button onClick={() => setAuthOpen(true)}><Icon.user /> Hello, Log in</button>
          )}
          <Link to="/orders"><Icon.bag /> Orders</Link>
          <Link to="/cart"><Icon.cart /> Cart {count > 0 && <span className="cart-count">{count}</span>}</Link>
          <Link to="/admin" style={{ color: 'var(--teal)', fontWeight: 600 }}><Icon.grid size={20} /> Admin</Link>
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
