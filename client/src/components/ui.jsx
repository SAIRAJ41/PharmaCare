import { createContext, useCallback, useContext, useState } from 'react';

// ---------- Toasts ----------
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  // toast('Saved') or toast(errorObject, 'error')
  const toast = useCallback((msg, type = 'ok') => {
    const id = Math.random();
    const item = typeof msg === 'string' ? { text: msg } : { text: msg.message, code: msg.sqlCode };
    setList((l) => [...l, { id, type, ...item }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="toasts">
        {list.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.text}
            {t.code && <small>MySQL: {t.code}</small>}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- Modal ----------
export function Modal({ title, onClose, children, footer, wide }) {
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="x" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Confirm({ text, onYes, onNo }) {
  return (
    <Modal title="Please confirm" onClose={onNo}
      footer={<><button className="btn btn-ghost" onClick={onNo}>Cancel</button><button className="btn btn-primary" style={{ background: 'var(--danger)' }} onClick={onYes}>Yes, delete</button></>}>
      <p style={{ margin: 0 }}>{text}</p>
    </Modal>
  );
}

// ---------- Form field ----------
export function Field({ label, required, error, children, full }) {
  return (
    <div className={`field ${full ? 'full' : ''}`}>
      <label>{label} {required && <span className="req">*</span>}</label>
      {children}
      {error && <span className="msg">{error}</span>}
    </div>
  );
}

export function ErrorAlert({ error }) {
  if (!error) return null;
  return <div className="alert error">⚠ {error.message}{error.sqlCode && <code>{error.sqlCode}</code>}</div>;
}

export function StockChip({ status, days }) {
  if (status === 'EXPIRED') return <span className="chip bad">Expired</span>;
  if (status === 'EXPIRING') return <span className="chip warn">{days} days left</span>;
  return <span className="chip ok">Good</span>;
}
