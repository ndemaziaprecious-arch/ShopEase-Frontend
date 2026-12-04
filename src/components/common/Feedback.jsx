export function ErrorMessage({ children }) { return children ? <div className="notice notice-error" role="alert">{children}</div> : null; }
export function SuccessMessage({ children }) { return children ? <div className="notice notice-success" role="status">{children}</div> : null; }
export function Loading({ label = 'Loading…' }) { return <div className="loading-state" role="status">{label}</div>; }
export function EmptyState({ title = 'Nothing here yet', description = 'There is no information to display.' }) { return <div className="empty-state"><strong>{title}</strong><p>{description}</p></div>; }
export function StatusBadge({ value }) { const normalized = String(value || 'UNKNOWN').toLowerCase().replaceAll('_', ' '); return <span className={`status-pill status-${normalized.replaceAll(' ', '-')}`}>{normalized}</span>; }
export function PageTitle({ eyebrow, title, description, action }) { return <div className="page-title-row"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>; }
