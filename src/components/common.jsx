import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Inbox } from 'lucide-react';

export function Card({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <header className="card-head">
          <div>
            {title && <h3>{title}</h3>}
            {subtitle && <p className="muted small">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Kpi({ icon: Icon, label, value, hint, tone = 'accent' }) {
  return (
    <div className={`kpi tone-${tone}`}>
      <div className="kpi-icon"><Icon size={18} /></div>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {hint && <div className="kpi-hint">{hint}</div>}
    </div>
  );
}

const DECISION_TONE = { Approve: 'good', 'Manual review': 'warn', Decline: 'bad', Approved: 'good', Declined: 'bad' };
const BAND_TONE = { Low: 'good', Medium: 'info', High: 'warn', 'Very high': 'bad' };

export function DecisionBadge({ value }) {
  return <span className={`badge badge-${DECISION_TONE[value] || 'muted'}`}><i />{value}</span>;
}

export function BandBadge({ value }) {
  return <span className={`badge badge-outline badge-${BAND_TONE[value] || 'muted'}`}>{value}</span>;
}

export const bandTone = (b) => BAND_TONE[b] || 'muted';

export function Skeleton({ h = 16, w = '100%', r = 8 }) {
  return <span className="skeleton" style={{ height: h, width: w, borderRadius: r }} />;
}

export function SkeletonPage() {
  return (
    <div className="page" aria-busy="true" aria-label="Training model">
      <div className="kpi-grid">
        {[0, 1, 2, 3].map((i) => <div key={i} className="kpi"><Skeleton h={14} w="50%" /><Skeleton h={30} w="70%" /><Skeleton h={12} w="40%" /></div>)}
      </div>
      <div className="grid-2">
        <div className="card"><Skeleton h={18} w="40%" /><Skeleton h={180} /></div>
        <div className="card"><Skeleton h={18} w="40%" /><Skeleton h={180} /></div>
      </div>
    </div>
  );
}

export function Empty({ title = 'Nothing here', children, icon: Icon = Inbox }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon size={22} /></div>
      <strong>{title}</strong>
      {children && <p className="muted small">{children}</p>}
    </div>
  );
}

export function ScoreRing({ score, tone = 'good', size = 148, label = 'CreditLens score' }) {
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.max(0, Math.min(100, score)) / 100);
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label}: ${score} of 100`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`var(--${tone})`} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={off}
          transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dashoffset .6s ease' }} />
      </svg>
      <div className="ring-center">
        <span className="ring-score">{score}</span>
        <span className="ring-label">/ 100</span>
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="drawer-wrap" role="dialog" aria-modal="true" aria-label={title}>
      <div className="drawer-scrim" onClick={onClose} />
      <aside className="drawer">
        <header className="drawer-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>,
    document.body,
  );
}

export function Stat({ label, value, mono = true }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className={`stat-value ${mono ? 'mono' : ''}`}>{value}</span>
    </div>
  );
}

export function RuleList({ rules }) {
  if (!rules.length) return <Empty title="No rules fired">This application clears every policy rule.</Empty>;
  return (
    <ul className="rules">
      {rules.map((r) => (
        <li key={r.code}>
          <span className="rule-pts">+{r.points}</span>
          <div>
            <strong>{r.label}</strong> <code className="rule-code">{r.code}</code>
            <p className="muted small">{r.detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
