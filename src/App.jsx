import { useEffect, useState, useCallback } from 'react';
import { LayoutDashboard, ListChecks, Gauge, Sun, Moon, Aperture, Cpu } from 'lucide-react';
import { buildModel } from './ml/pipeline.js';
import { SkeletonPage } from './components/common.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Applications from './pages/Applications.jsx';
import Assess from './pages/Assess.jsx';
import { storage } from './lib/format.js';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, sub: 'Portfolio and model health' },
  { id: 'applications', label: 'Applications', icon: ListChecks, sub: 'Review and decide' },
  { id: 'assess', label: 'Assess', icon: Gauge, sub: 'Score a new applicant' },
];

const initialPage = () => {
  const h = window.location.hash.replace('#/', '');
  return NAV.some((n) => n.id === h) ? h : 'dashboard';
};

const initialTheme = () => {
  const saved = storage.get('creditlens.theme', null);
  if (saved === 'light' || saved === 'dark') return saved;
  try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch { return 'light'; }
};

export default function App() {
  const [bundle, setBundle] = useState(null);
  const [page, setPage] = useState(initialPage);
  const [theme, setTheme] = useState(initialTheme);
  const [overrides, setOverrides] = useState(() => storage.get('creditlens.overrides', {}) || {});

  // Train after first paint so the skeleton shows while the model fits.
  useEffect(() => {
    const t = setTimeout(() => setBundle(buildModel()), 30);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    storage.set('creditlens.theme', theme);
  }, [theme]);

  useEffect(() => {
    const onHash = () => setPage(initialPage());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (id) => { window.location.hash = `#/${id}`; setPage(id); window.scrollTo(0, 0); };

  const setOverride = useCallback((id, value) => {
    setOverrides((prev) => {
      const next = { ...prev };
      if (value) next[id] = value; else delete next[id];
      storage.set('creditlens.overrides', next);
      return next;
    });
  }, []);

  const current = NAV.find((n) => n.id === page);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark"><Aperture size={20} /></span>
          <div><b>CreditLens</b><span>Loan risk intelligence</span></div>
        </div>
        <nav>
          {NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => go(id)} aria-current={page === id ? 'page' : undefined}>
              <Icon size={18} /> <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="model-chip">
            <Cpu size={14} />
            {bundle
              ? <span>Model trained in-browser · AUC <b className="mono">{bundle.metrics.auc.toFixed(3)}</b></span>
              : <span>Training model…</span>}
          </div>
          <button className="theme-toggle" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme">
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'} mode</span>
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1>{current.label}</h1>
            <p className="muted small">{current.sub}</p>
          </div>
          <span className="pill">Synthetic data · seed 42</span>
        </header>
        {!bundle ? <SkeletonPage /> : (
          <>
            {page === 'dashboard' && <Dashboard bundle={bundle} />}
            {page === 'applications' && <Applications bundle={bundle} overrides={overrides} setOverride={setOverride} />}
            {page === 'assess' && <Assess bundle={bundle} />}
          </>
        )}
      </main>
    </div>
  );
}
