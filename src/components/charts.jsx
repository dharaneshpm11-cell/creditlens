// Hand-written SVG / CSS charts. No chart library.
import { useState } from 'react';
import { num, pct } from '../lib/format.js';
import { bandTone } from './common.jsx';

export function Funnel({ stages }) {
  const max = stages[0]?.value || 1;
  return (
    <ol className="funnel">
      {stages.map((s, i) => {
        const w = (s.value / max) * 100;
        const conv = i ? s.value / stages[i - 1].value : null;
        return (
          <li key={s.label}>
            <div className="funnel-top">
              <span>{s.label}</span>
              <span className="mono">{num(s.value)} {conv != null && <em className="muted">· {pct(conv, 0)} of prev</em>}</span>
            </div>
            <div className="funnel-track"><div className="funnel-bar" style={{ width: `${w}%`, opacity: 1 - i * 0.16 }} /></div>
          </li>
        );
      })}
    </ol>
  );
}

export function BandChart({ bands }) {
  const max = Math.max(...bands.map((b) => b.count), 1);
  const H = 150;
  return (
    <div className="bandchart">
      {bands.map((b) => (
        <div key={b.band} className="band-col">
          <span className="mono small">{b.count}</span>
          <div className="band-bar-wrap" style={{ height: H }}>
            <div className="band-bar" style={{ height: `${(b.count / max) * 100}%`, background: `var(--${bandTone(b.band)})` }} />
          </div>
          <strong className="small">{b.band}</strong>
          <span className="muted xsmall">{b.rate}% p.a.</span>
          <span className="muted xsmall" title="Share of applicants in this band who actually defaulted">{pct(b.actual, 0)} defaulted</span>
        </div>
      ))}
    </div>
  );
}

/** Diverging bars around zero: right = pushes risk up, left = pushes risk down. */
export function DivergingBars({ items, format = (v) => (v > 0 ? '+' : '') + v.toFixed(2) }) {
  const max = Math.max(...items.map((c) => Math.abs(c.value)), 0.01);
  return (
    <div className="diverge">
      <div className="diverge-legend xsmall muted"><span>◀ lowers risk</span><span>raises risk ▶</span></div>
      {items.map((c) => {
        const w = (Math.abs(c.value) / max) * 50;
        const up = c.value > 0;
        return (
          <div key={c.key} className="diverge-row">
            <span className="diverge-label small">{c.label}</span>
            <div className="diverge-track">
              <span className="diverge-axis" />
              <span className={`diverge-bar ${up ? 'up' : 'down'}`}
                style={up ? { left: '50%', width: `${w}%` } : { right: '50%', width: `${w}%` }} />
            </div>
            <span className={`mono small diverge-val ${up ? 'text-bad' : 'text-good'}`}>{format(c.value)}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Confusion({ c }) {
  const cells = [
    ['TN', c.tn, 'Predicted repay, did repay', 'good'],
    ['FP', c.fp, 'Predicted default, did repay', 'warn'],
    ['FN', c.fn, 'Predicted repay, defaulted', 'bad'],
    ['TP', c.tp, 'Predicted default, defaulted', 'good'],
  ];
  return (
    <div className="confusion">
      <span />
      <span className="xsmall muted cm-h">Pred. repay</span>
      <span className="xsmall muted cm-h">Pred. default</span>
      <span className="xsmall muted cm-v">Actual repay</span>
      {cells.slice(0, 2).map(([k, v, t, tone]) => <div key={k} className={`cm-cell cm-${tone}`} title={t}><b className="mono">{v}</b><span className="xsmall">{k}</span></div>)}
      <span className="xsmall muted cm-v">Actual default</span>
      {cells.slice(2).map(([k, v, t, tone]) => <div key={k} className={`cm-cell cm-${tone}`} title={t}><b className="mono">{v}</b><span className="xsmall">{k}</span></div>)}
    </div>
  );
}

export function TrendChart({ days }) {
  const [hover, setHover] = useState(null);
  const W = 640, H = 200, P = { l: 30, r: 12, t: 14, b: 26 };
  const max = Math.max(...days.map((d) => d.total), 1);
  const yMax = Math.ceil(max / 10) * 10;
  const x = (i) => P.l + (i * (W - P.l - P.r)) / (days.length - 1);
  const y = (v) => H - P.b - (v / yMax) * (H - P.t - P.b);
  const line = (k) => days.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[k]).toFixed(1)}`).join(' ');
  const area = `${line('total')} L${x(days.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const ticks = [0, yMax / 2, yMax];
  return (
    <div className="trend">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Applications per day over 14 days" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} className="grid-line" />
            <text x={P.l - 6} y={y(t) + 4} textAnchor="end" className="axis-text">{t}</text>
          </g>
        ))}
        <path d={area} fill="url(#trendFill)" />
        <path d={line('total')} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" />
        <path d={line('approved')} fill="none" stroke="var(--good)" strokeWidth="2" strokeDasharray="5 4" />
        {days.map((d, i) => (
          <g key={d.label}>
            {(days.length - 1 - i) % 2 === 0 &&<text x={x(i)} y={H - 6} textAnchor="middle" className="axis-text">{d.label}</text>}
            <rect x={x(i) - 18} y={P.t} width={36} height={H - P.t - P.b} fill="transparent" onMouseEnter={() => setHover(i)} />
            {hover === i && <line x1={x(i)} x2={x(i)} y1={P.t} y2={H - P.b} className="hover-line" />}
            <circle cx={x(i)} cy={y(d.total)} r={hover === i ? 5 : 3} fill="var(--surface)" stroke="var(--accent)" strokeWidth="2" />
          </g>
        ))}
      </svg>
      <div className="trend-foot small">
        <span><i className="dot" style={{ background: 'var(--accent)' }} />Applications</span>
        <span><i className="dot dash" style={{ background: 'var(--good)' }} />Auto-approved</span>
        {hover != null && <span className="mono trend-tip">{days[hover].label}: {days[hover].total} received, {days[hover].approved} approved</span>}
      </div>
    </div>
  );
}

export function LossCurve({ history }) {
  const W = 220, H = 56;
  const max = history[0], min = Math.min(...history);
  const step = Math.max(1, Math.floor(history.length / 80));
  const pts = history.filter((_, i) => i % step === 0)
    .map((v, i, a) => `${((i / (a.length - 1)) * W).toFixed(1)},${(4 + ((max - v) / (max - min || 1)) * (H - 8)).toFixed(1)}`)
    .join(' ');
  return (
    <svg className="losscurve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Training loss curve">
      <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="2" />
    </svg>
  );
}
