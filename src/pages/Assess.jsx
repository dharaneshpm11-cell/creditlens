import { useState } from 'react';
import { Calculator, FileText, Sparkles, Gauge } from 'lucide-react';
import { Card, Empty, RuleList, ScoreRing, BandBadge, DecisionBadge, bandTone } from '../components/common.jsx';
import { DivergingBars } from '../components/charts.jsx';
import { VerdictCompare, EmiBreakdown } from '../components/assessment.jsx';
import { scoreApplicant } from '../ml/pipeline.js';
import { PURPOSE_NAMES } from '../data/applicants.js';
import { writeMemo } from '../lib/memo.js';
import { pct } from '../lib/format.js';
import { PRESETS } from './presets.js';



const FIELDS = [
  ['age', 'Age', 18, 75, 1],
  ['yearsEmployed', 'Years employed', 0, 45, 0.1],
  ['monthlyIncome', 'Monthly income (₹)', 0, 10000000, 1000],
  ['creditScore', 'Credit score', 300, 900, 1],
  ['existingEmi', 'Existing EMIs (₹/mo)', 0, 10000000, 500],
  ['loanAmount', 'Loan amount (₹)', 0, 100000000, 10000],
  ['tenureMonths', 'Tenure (months)', 1, 360, 1],
  ['dependents', 'Dependents', 0, 10, 1],
];

export default function Assess({ bundle }) {
  const [form, setForm] = useState({ ...PRESETS['Salaried prime'], name: 'New applicant' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const applyPreset = (name) => { setForm({ ...PRESETS[name] }); setResult(null); setError(''); };

  const score = (e) => {
    e.preventDefault();
    const app = { ...form };
    for (const [k, label, min, max] of FIELDS) {
      const v = Number(app[k]);
      if (!Number.isFinite(v) || v < min || v > max) { setError(`${label} must be between ${min} and ${max}.`); return; }
      app[k] = v;
    }
    if (app.monthlyIncome <= 0 || app.loanAmount <= 0) { setError('Income and loan amount must be above zero.'); return; }
    setError('');
    const r = scoreApplicant(bundle.model, app);
    setResult({ app, r, memo: writeMemo(app, r) });
  };

  return (
    <div className="page assess">
      <Card title="Applicant" subtitle="Load a preset or enter details, then press Score" className="assess-form">
        <div className="presets">
          {Object.keys(PRESETS).map((p) => (
            <button key={p} type="button" className={`chip ${form.name === p ? 'active' : ''}`} onClick={() => applyPreset(p)}>
              <Sparkles size={13} /> {p}
            </button>
          ))}
        </div>
        <form onSubmit={score} className="form-grid">
          <label className="field">
            <span>Employment</span>
            <select value={form.employment} onChange={(e) => set('employment', e.target.value)}>
              <option value="salaried">Salaried</option><option value="self-employed">Self-employed</option><option value="gig">Gig</option>
            </select>
          </label>
          <label className="field">
            <span>Purpose</span>
            <select value={form.purpose} onChange={(e) => set('purpose', e.target.value)}>
              {PURPOSE_NAMES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          {FIELDS.map(([k, label, min, max, step]) => (
            <label key={k} className="field">
              <span>{label}</span>
              <input type="number" value={form[k]} min={min} max={max} step={step} onChange={(e) => set(k, e.target.value)} />
            </label>
          ))}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="btn primary wide"><Calculator size={16} /> Score</button>
        </form>
      </Card>

      <div className="stack">
        {!result ? (
          <Card><Empty title="No score yet" icon={Gauge}>Pick a preset or fill the form, then press Score to see the decision, reasons, EMI and memo.</Empty></Card>
        ) : (
          <>
            <Card title="Result" subtitle={result.app.name}>
              <div className="result-hero">
                <ScoreRing score={result.r.score} tone={bandTone(result.r.band)} />
                <div className="stack-sm">
                  <span className="muted small">Default probability</span>
                  <span className="hero-num mono">{pct(result.r.pd)}</span>
                  <div className="row-gap"><BandBadge value={result.r.band} /><DecisionBadge value={result.r.decision} /></div>
                  <span className="muted xsmall">Score = 100 × (1 − default probability)</span>
                </div>
              </div>
              <VerdictCompare r={result.r} />
            </Card>
            <div className="grid-2">
              <Card title="Reasons" subtitle={`${result.r.points} rule points`}>
                <RuleList rules={result.r.rules} />
              </Card>
              <Card title="Model drivers" subtitle="Contribution to log-odds for this applicant">
                <DivergingBars items={result.r.contributions.slice(0, 6)} />
              </Card>
            </div>
            <Card title="EMI breakdown" subtitle={`Rate fixed by risk band: ${result.r.band}`}>
              <EmiBreakdown app={result.app} r={result.r} />
            </Card>
            <Card title="Underwriter memo" action={<span className="tag"><FileText size={13} /> Rule-based memo</span>}>
              <div className="memo">{result.memo.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}</div>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
