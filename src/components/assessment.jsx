import { Scale, Brain } from 'lucide-react';
import { DecisionBadge, Stat } from './common.jsx';
import { inr, pct } from '../lib/format.js';

/** Rules and model shown side by side, then the policy's final call. */
export function VerdictCompare({ r }) {
  return (
    <div className="compare">
      <div className="compare-col">
        <div className="compare-head"><Scale size={15} /> Policy rules</div>
        <div className="compare-big mono">{r.points} <small>pts</small></div>
        <DecisionBadge value={r.ruleVerdict} />
        <p className="xsmall muted">≥50 decline · ≥20 review</p>
      </div>
      <div className="compare-col">
        <div className="compare-head"><Brain size={15} /> ML model</div>
        <div className="compare-big mono">{pct(r.pd)} <small>PD</small></div>
        <DecisionBadge value={r.modelVerdict} />
        <p className="xsmall muted">≥45% decline · ≥20% review</p>
      </div>
      <div className="compare-final">
        <span className="muted small">Final decision (stricter of the two)</span>
        <DecisionBadge value={r.decision} />
      </div>
    </div>
  );
}

export function EmiBreakdown({ app, r }) {
  return (
    <div className="stat-grid">
      <Stat label="Loan amount" value={inr(app.loanAmount)} />
      <Stat label="Interest rate" value={`${r.rate}% p.a. (${r.band})`} />
      <Stat label="Tenure" value={`${app.tenureMonths} months`} />
      <Stat label="Monthly EMI" value={inr(r.emi)} />
      <Stat label="Total interest" value={inr(r.totalInterest)} />
      <Stat label="Total payable" value={inr(r.totalPayable)} />
      <Stat label="Existing EMIs" value={inr(app.existingEmi)} />
      <Stat label="FOIR after loan" value={pct(r.foirAtRate)} />
    </div>
  );
}
