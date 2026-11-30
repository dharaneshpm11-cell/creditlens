import { useMemo, useState, useEffect } from 'react';
import { Search, ChevronLeft, ChevronRight, Check, Ban, RotateCcw, SearchX } from 'lucide-react';
import { Card, DecisionBadge, BandBadge, Drawer, Empty, RuleList, Stat, ScoreRing, bandTone } from '../components/common.jsx';
import { DivergingBars } from '../components/charts.jsx';
import { VerdictCompare, EmiBreakdown } from '../components/assessment.jsx';
import { BANDS } from '../ml/policy.js';
import { inr, inrShort, pct, titleCase } from '../lib/format.js';

const PAGE = 12;

export default function Applications({ bundle, overrides, setOverride }) {
  const [q, setQ] = useState('');
  const [decision, setDecision] = useState('all');
  const [band, setBand] = useState('all');
  const [employment, setEmployment] = useState('all');
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState(null);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return bundle.scored.filter((a) =>
      (!needle || a.name.toLowerCase().includes(needle) || a.id.toLowerCase().includes(needle)) &&
      (decision === 'all' || a.decision === decision) &&
      (band === 'all' || a.band === band) &&
      (employment === 'all' || a.employment === employment));
  }, [bundle.scored, q, decision, band, employment]);

  useEffect(() => setPage(0), [q, decision, band, employment]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const view = rows.slice(page * PAGE, page * PAGE + PAGE);
  const open = openId ? bundle.scored.find((a) => a.id === openId) : null;
  const reset = () => { setQ(''); setDecision('all'); setBand('all'); setEmployment('all'); };
  const reviewed = Object.keys(overrides).length;

  return (
    <div className="page">
      <Card
        title="Applications"
        subtitle={`${rows.length} of ${bundle.scored.length} shown · ${reviewed} underwriter decision${reviewed === 1 ? '' : 's'} saved`}
        action={
          <div className="filters">
            <label className="search">
              <Search size={15} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or ID" aria-label="Search applications" />
            </label>
            <select value={decision} onChange={(e) => setDecision(e.target.value)} aria-label="Filter by decision">
              <option value="all">All decisions</option>
              <option>Approve</option><option>Manual review</option><option>Decline</option>
            </select>
            <select value={band} onChange={(e) => setBand(e.target.value)} aria-label="Filter by risk band">
              <option value="all">All risk bands</option>
              {BANDS.map((b) => <option key={b.band}>{b.band}</option>)}
            </select>
            <select value={employment} onChange={(e) => setEmployment(e.target.value)} aria-label="Filter by employment">
              <option value="all">All employment</option>
              <option value="salaried">Salaried</option><option value="self-employed">Self-employed</option><option value="gig">Gig</option>
            </select>
          </div>
        }
      >
        {rows.length === 0 ? (
          <Empty title="No applications match" icon={SearchX}>
            Try a different search or <button className="link" onClick={reset}>clear all filters</button>.
          </Empty>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Applicant</th><th>Employment</th><th className="num">Income / mo</th><th className="num">Loan</th>
                    <th className="num">Score</th><th className="num">Default prob.</th><th>Risk band</th><th>Decision</th>
                  </tr>
                </thead>
                <tbody>
                  {view.map((a) => (
                    <tr key={a.id} tabIndex={0} onClick={() => setOpenId(a.id)} onKeyDown={(e) => e.key === 'Enter' && setOpenId(a.id)}>
                      <td><div className="who"><span className="avatar">{a.name.split(' ').map((p) => p[0]).join('')}</span><div><b>{a.name}</b><span className="muted xsmall mono">{a.id} · {a.purpose}</span></div></div></td>
                      <td>{titleCase(a.employment)}</td>
                      <td className="num mono">{inrShort(a.monthlyIncome)}</td>
                      <td className="num mono">{inrShort(a.loanAmount)}</td>
                      <td className="num mono">{a.creditScore}</td>
                      <td className="num"><span className="pd-cell"><span className="pd-bar"><span style={{ width: `${a.pd * 100}%`, background: `var(--${bandTone(a.band)})` }} /></span><span className="mono">{pct(a.pd)}</span></span></td>
                      <td><BandBadge value={a.band} /></td>
                      <td><div className="dec-cell"><DecisionBadge value={a.decision} />{overrides[a.id] && <DecisionBadge value={overrides[a.id]} />}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pager">
              <span className="muted small">Page {page + 1} of {pages}</span>
              <div>
                <button className="btn ghost" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
                <button className="btn ghost" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
              </div>
            </div>
          </>
        )}
      </Card>

      <Drawer open={!!open} onClose={() => setOpenId(null)} title={open ? `${open.name} · ${open.id}` : ''}>
        {open && (
          <div className="stack">
            <div className="drawer-hero">
              <ScoreRing score={open.score} tone={bandTone(open.band)} size={116} />
              <div className="stack-sm">
                <span className="muted small">Probability of default</span>
                <span className="hero-num mono">{pct(open.pd)}</span>
                <div className="row-gap"><BandBadge value={open.band} /><DecisionBadge value={open.decision} /></div>
              </div>
            </div>
            <div className="stat-grid">
              <Stat label="Age" value={open.age} />
              <Stat label="Employment" value={`${titleCase(open.employment)} · ${open.yearsEmployed} yrs`} mono={false} />
              <Stat label="Monthly income" value={inr(open.monthlyIncome)} />
              <Stat label="Credit score" value={open.creditScore} />
              <Stat label="Purpose" value={open.purpose} mono={false} />
              <Stat label="Dependents" value={open.dependents} />
            </div>
            <h4>Rules vs model</h4>
            <VerdictCompare r={open} />
            <h4>Reasons</h4>
            <RuleList rules={open.rules} />
            <h4>Model drivers for this applicant</h4>
            <DivergingBars items={open.contributions.slice(0, 5)} />
            <h4>EMI</h4>
            <EmiBreakdown app={open} r={open} />
            <div className="underwriter">
              <div>
                <strong>Underwriter decision</strong>
                <p className="muted xsmall">{overrides[open.id] ? `Saved: ${overrides[open.id]}` : 'Not reviewed yet. Saved in this browser only.'}</p>
              </div>
              <div className="row-gap">
                {overrides[open.id] && <button className="btn ghost" onClick={() => setOverride(open.id, null)}><RotateCcw size={15} /> Undo</button>}
                <button className="btn danger" onClick={() => setOverride(open.id, 'Declined')}><Ban size={15} /> Decline</button>
                <button className="btn primary" onClick={() => setOverride(open.id, 'Approved')}><Check size={15} /> Approve</button>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
