import { inr, pct } from './format.js';

/**
 * Rule-based underwriter memo: a fixed string template filled from computed
 * signals. No language model is involved.
 */
const lc = (s) => (/^[A-Z]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

export function writeMemo(app, r) {
  const ruleText = r.rules.length
    ? `${r.rules.length} policy rule${r.rules.length > 1 ? 's' : ''} fired (${r.points} points): ${r.rules.map((x) => lc(x.label)).join('; ')}.`
    : 'No policy rules fired (0 points).';
  const up = r.contributions.filter((c) => c.value > 0.05).slice(0, 2).map((c) => lc(c.label));
  const down = r.contributions.filter((c) => c.value < -0.05).slice(0, 2).map((c) => lc(c.label));
  const drivers = [
    up.length ? `risk is pushed up mainly by ${up.join(' and ')}` : null,
    down.length ? `pulled down by ${down.join(' and ')}` : null,
  ].filter(Boolean).join(', ');
  const action = {
    Approve: `Recommend approval at ${r.rate}% p.a. in the ${r.band} band.`,
    'Manual review': `Refer to a senior underwriter. Verify income documents${r.rules.some((x) => x.code === 'R1_FOIR') ? ' and consider a smaller amount or longer tenure to bring FOIR under 50%' : ''}.`,
    Decline: 'Recommend decline under the current policy. The applicant may reapply with a lower amount or after improving the bureau score.',
  }[r.decision];

  return [
    `${app.name || 'Applicant'} (${app.age}, ${app.employment}, ${app.yearsEmployed} yrs employed) requests ${inr(app.loanAmount)} for ${String(app.purpose).toLowerCase()} over ${app.tenureMonths} months against a monthly income of ${inr(app.monthlyIncome)}.`,
    `The model estimates a ${pct(r.pd)} probability of default (${r.band} band)${drivers ? `; ${drivers}` : ''}. ${ruleText}`,
    `At ${r.rate}% the EMI is ${inr(r.emi)}, taking total obligations to ${pct(r.foirAtRate)} of income. Rules say "${r.ruleVerdict}", the model says "${r.modelVerdict}"; policy takes the stricter: ${r.decision}.`,
    action,
  ].join('\n\n');
}
