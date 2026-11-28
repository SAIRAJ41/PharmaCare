import { NavLink, Outlet, Link, Navigate, useNavigate } from 'react-router-dom';
import { useStore } from '../store/StoreContext';
import { Logo, Icon } from '../components/Icons';

const NAV = [
  ['Overview', [['/admin', 'Dashboard', Icon.grid, true]]],
  ['Inventory', [['/admin/medicines', 'Medicines', Icon.pill], ['/admin/batches', 'Stock Batches', Icon.box], ['/admin/suppliers', 'Suppliers', Icon.truck]]],
  ['Patients & Sales', [['/admin/customers', 'Customers', Icon.users], ['/admin/prescriptions', 'Prescriptions', Icon.rx], ['/admin/sales', 'Sales & Billing', Icon.receipt]]],
  ['Insights', [['/admin/reports', 'Reports', Icon.chart]]],
];

export default function AdminLayout() {
  const nav = useNavigate();
  const { isAdmin, logout } = useStore();
  if (!isAdmin) return <Navigate to="/?login=1" replace />; // admin token required -> store login modal
  const signOut = () => { logout(); nav('/', { replace: true }); };

  return (
    <>
      <header className="topbar">
        <Link to="/admin"><Logo admin /></Link>
        <div className="divider-v" />
        <div className="loc"><small>Branch</small><b>Farmagudi, Ponda</b></div>
        <div className="top-actions">
          <span><Icon.user /> Hello, Pharmacist</span>
          <Link to="/"><Icon.store /> Open Store</Link>
          <button onClick={signOut} title="Log out"><Icon.logout /> Logout</button>
        </div>
      </header>
      <div className="admin">
        <aside className="sidebar">
          {NAV.map(([grp, links]) => (
            <div key={grp}>
              <div className="grp">{grp}</div>
              {links.map(([to, label, Ic, end]) => (
                <NavLink key={to} to={to} end={end}><Ic size={20} /> {label}</NavLink>
              ))}
            </div>
          ))}
        </aside>
        <main className="admin-main"><Outlet /></main>
      </div>
    </>
  );
}
