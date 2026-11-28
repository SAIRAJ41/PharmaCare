import { NavLink, Outlet, Link } from 'react-router-dom';
import { Logo, Icon } from '../components/Icons';

const NAV = [
  ['Overview', [['/admin', 'Dashboard', Icon.grid, true]]],
  ['Inventory', [['/admin/medicines', 'Medicines', Icon.pill], ['/admin/batches', 'Stock Batches', Icon.box], ['/admin/suppliers', 'Suppliers', Icon.truck]]],
  ['Patients & Sales', [['/admin/customers', 'Customers', Icon.users], ['/admin/prescriptions', 'Prescriptions', Icon.rx], ['/admin/sales', 'Sales & Billing', Icon.receipt]]],
  ['Insights', [['/admin/reports', 'Reports', Icon.chart]]],
];

export default function AdminLayout() {
  return (
    <>
      <header className="topbar">
        <Link to="/admin"><Logo admin /></Link>
        <div className="divider-v" />
        <div className="loc"><small>Branch</small><b>Farmagudi, Ponda</b></div>
        <div className="top-actions">
          <span><Icon.user /> Hello, Pharmacist</span>
          <Link to="/"><Icon.store /> Open Store</Link>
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
