// Prints every number quoted in the docs, computed by the same code the app runs.
import { buildModel, scoreApplicant } from '../src/ml/pipeline.js';
import { BANDS } from '../src/ml/policy.js';
import { evaluate, trainTestSplit } from '../src/ml/logistic.js';
import { PRESETS } from '../src/pages/presets.js';

const b = buildModel();
const s = b.scored;
const count = (f) => s.filter(f).length;
const pct = (v) => `${(v * 100).toFixed(1)}%`;

console.log('## Data');
console.log(`applicants: ${s.length}, train ${b.trainSize}, test ${b.testSize}, observed default rate ${pct(b.defaultRate)}`);
console.log(`employment: ${['salaried', 'self-employed', 'gig'].map((e) => `${e} ${count((a) => a.employment === e)}`).join(', ')}`);

console.log('\n## Model (test set, threshold', b.metrics.threshold + ')');
const m = b.metrics;
console.log(`accuracy ${pct(m.accuracy)}, precision ${pct(m.precision)}, recall ${pct(m.recall)}, AUC ${m.auc.toFixed(3)}`);
console.log(`confusion TP ${m.confusion.tp}, FP ${m.confusion.fp}, TN ${m.confusion.tn}, FN ${m.confusion.fn}`);
console.log(`log-loss ${b.model.lossHistory[0].toFixed(3)} -> ${b.model.lossHistory.at(-1).toFixed(3)} over ${b.model.epochs} epochs (lr ${b.model.lr}, L2 ${b.model.l2})`);
const { test } = trainTestSplit(b.scored.length, 0.2, 7);
for (const t of [0.35, 0.4, 0.5]) {
  const e = evaluate(test.map((i) => b.scored[i].defaulted), test.map((i) => b.scored[i].pd), t);
  console.log(`threshold ${t}: precision ${pct(e.precision)}, recall ${pct(e.recall)}`);
}
console.log('coefficients:', b.coefs.map((c) => `${c.label} ${c.weight > 0 ? '+' : ''}${c.weight.toFixed(3)}`).join('; '));

console.log('\n## Portfolio');
const approved = count((a) => a.decision === 'Approve');
console.log(`decisions: Approve ${approved}, Manual review ${count((a) => a.decision === 'Manual review')}, Decline ${count((a) => a.decision === 'Decline')}`);
console.log(`approval rate ${pct(approved / s.length)}, avg PD ${pct(s.reduce((t, a) => t + a.pd, 0) / s.length)}`);
console.log(`funnel: received ${s.length}, passed rules ${count((a) => a.ruleVerdict !== 'Decline')}, cleared by model ${count((a) => a.ruleVerdict !== 'Decline' && a.modelVerdict !== 'Decline')}, auto-approved ${approved}`);
for (const band of BANDS) {
  const inB = s.filter((a) => a.band === band.band);
  console.log(`band ${band.band}: ${inB.length} applicants, ${band.rate}% p.a., actual default ${pct(inB.filter((a) => a.defaulted).length / (inB.length || 1))}`);
}
const rc = {};
s.forEach((a) => a.rules.forEach((r) => (rc[r.code] = (rc[r.code] || 0) + 1)));
console.log('rule fire counts:', JSON.stringify(rc));
const agree = count((a) => a.ruleVerdict === a.modelVerdict);
console.log(`rules and model agree on ${agree}/${s.length}; rules stricter ${count((a) => ['Approve', 'Manual review', 'Decline'].indexOf(a.ruleVerdict) > ['Approve', 'Manual review', 'Decline'].indexOf(a.modelVerdict))}; model stricter ${count((a) => ['Approve', 'Manual review', 'Decline'].indexOf(a.modelVerdict) > ['Approve', 'Manual review', 'Decline'].indexOf(a.ruleVerdict))}`);
const first = s[0];
console.log(`first row: ${first.id} ${first.name}, PD ${pct(first.pd)}, ${first.band}, ${first.decision}`);

console.log('\n## Presets');
for (const [name, app] of Object.entries(PRESETS)) {
  const r = scoreApplicant(b.model, app);
  console.log(`${name}: score ${r.score}, PD ${pct(r.pd)}, ${r.band} @ ${r.rate}%, EMI ${Math.round(r.emi)}, FOIR after ${pct(r.foirAtRate)}, rules ${r.points} pts [${r.rules.map((x) => x.code).join(', ')}], rules=${r.ruleVerdict}, model=${r.modelVerdict}, final=${r.decision}`);
}
