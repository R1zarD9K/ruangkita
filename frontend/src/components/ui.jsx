import { useEffect } from 'react';
import { STATUS_LABEL } from '../format.js';
import { IcAlert, IcInfo, IcX, IcSearch, IcCheckCircle } from '../icons.jsx';

export function Badge({ status, children }) {
  const label = children || STATUS_LABEL[status] || status;
  return <span className={`badge badge-${status}`}>{label}</span>;
}

export function Alert({ type = 'error', children, onClose }) {
  const cls = type === 'success' ? 'alert-success' : type === 'info' ? 'alert-info' : 'alert-error';
  return (
    <div className={`alert ${cls}`} role="alert">
      {type === 'success' ? <IcCheckCircle width={17} height={17} style={{ flexShrink: 0, marginTop: 1 }} /> : type === 'info' ? <IcInfo width={17} height={17} style={{ flexShrink: 0, marginTop: 1 }} /> : <IcAlert width={17} height={17} style={{ flexShrink: 0, marginTop: 1 }} />}
      <div style={{ flex: 1 }}>{children}</div>
      {onClose && (
        <button type="button" className="icon-btn" style={{ width: 24, height: 24, background: 'transparent' }} onClick={onClose} aria-label="Tutup">
          <IcX width={15} height={15} />
        </button>
      )}
    </div>
  );
}

export function Modal({ title, subtitle, onClose, children, footer, size = '' }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div className={`modal ${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <div>
            <div className="modal-title">{title}</div>
            {subtitle && <div className="modal-sub">{subtitle}</div>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup"><IcX width={17} height={17} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmLabel = 'Hapus', danger = true, busy, onConfirm, onCancel }) {
  return (
    <Modal
      title={title}
      size="modal-sm"
      onClose={onCancel}
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>Batal</button>
          <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={busy}>{busy ? 'Memproses…' : confirmLabel}</button>
        </>
      )}
    >
      <p className="muted" style={{ fontSize: 14.5 }}>{message}</p>
    </Modal>
  );
}

export function Empty({ icon, title, text, action }) {
  return (
    <div className="empty">
      {icon && <div className="empty-icon">{icon}</div>}
      <div className="empty-title">{title}</div>
      {text && <div>{text}</div>}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  );
}

export function Spinner({ label = 'Memuat data…' }) {
  return (
    <div className="spinner-page"><div className="spinner" /><div>{label}</div></div>
  );
}

export function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="search-box">
      <IcSearch width={17} height={17} />
      <input className="input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}
