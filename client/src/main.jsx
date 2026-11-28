import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './styles.css';
import { ToastProvider } from './components/ui';
import { StoreProvider } from './store/StoreContext';
import StoreLayout from './store/StoreLayout';
import Home from './store/Home';
import Cart from './store/Cart';
import Orders from './store/Orders';
import AdminLayout from './admin/AdminLayout';
import Dashboard from './admin/Dashboard';
import EntityPage from './admin/EntityPage';
import Prescriptions from './admin/Prescriptions';
import Sales from './admin/Sales';
import Reports from './admin/Reports';
import { medicineCfg, supplierCfg, customerCfg, batchCfg } from './admin/entities';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ToastProvider>
      <StoreProvider>
        <BrowserRouter>
          <Routes>
            {/* Customer storefront */}
            <Route element={<StoreLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/orders" element={<Orders />} />
            </Route>
            {/* Pharmacist admin panel: one screen per ERD entity */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="medicines" element={<EntityPage key="m" cfg={medicineCfg} />} />
              <Route path="batches" element={<EntityPage key="b" cfg={batchCfg} />} />
              <Route path="suppliers" element={<EntityPage key="s" cfg={supplierCfg} />} />
              <Route path="customers" element={<EntityPage key="c" cfg={customerCfg} />} />
              <Route path="prescriptions" element={<Prescriptions />} />
              <Route path="sales" element={<Sales />} />
              <Route path="reports" element={<Reports />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </StoreProvider>
    </ToastProvider>
  </React.StrictMode>
);
