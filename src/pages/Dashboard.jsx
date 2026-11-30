import { useMemo } from 'react';
import { Users, CheckCircle2, Activity, Target } from 'lucide-react';
import { Card, Kpi } from '../components/common.jsx';
import { Funnel, BandChart, DivergingBars, Confusion, TrendChart, LossCurve } from '../components/charts.jsx';
import { BANDS } from '../ml/policy.js';
import { pct, num, dayLabel } from '../lib/format.js';

export default function Dashboard({ bundle }) {
  const { scored, metrics, coefs, model, trainSize, testSize, defaultRate } = bundle;

  const s = useMemo(() => {
    const n = scored.length;
    const approved = scored.filter((a) => a.decision === 'Approve').length;
    const passRules = scored.filter((a) => a.ruleVerdict !== 'Decline').length;
    const passBoth = scored.filter((a) => a.ruleVerdict !== 'Decline' && a.modelVerdict !== 'Decline').length;
    const avgPd = scored.reduce((t, a) => t + a.pd, 0) / n;
    const bands = BANDS.map((b) => {
      const inBand = scored.filter((a) => a.band === b.band);
      return { band: b.band, rate: b.rate, count: inBand.length,
        actual: inBand.length ? inBand.filter((a) => a.defaulted).length / inBand.length : 0 };
    });
    const days = Array.from({ length: 14 }, (_, i) => 13 - i).map((ago) => {
      const day = scored.filter((a) => a.daysAgo === ago);
      return { label: dayLabel(ago), total: day.length, approved: day.filter((a) => a.decision === 'Approve').length };
    });
    return { n, approved, passRules, passBoth, avgPd, bands, days };
  }, [scored]);

  return (
    <div className="page">
      <div className="kpi-grid">
        <Kpi icon={Users} label="Applications" value={num(s.n)} hint="Last 14 days, synthetic" />
        <Kpi icon={CheckCircle2} label="Approval rate" value={pct(s.approved / s.n)} hint={`${s.approved} auto-approved by policy`} tone="good" />
        <Kpi icon={Activity} label="Avg default probability" value={pct(s.avgPd)} hint={`Observed default rate ${pct(defaultRate)}`} tone="warn" />
        <Kpi icon={Target} label="Model AUC" value={metrics.auc.toFixed(3)} hint={`On ${testSize} held-out applicants`} tone="info" />
      </div>

      <div className="grid-2">
        <Card title="Approval funnel" subtitle="Each stage applies one more part of the written policy">
          <Funnel stages={[
            { label: 'Applications received', value: s.n },
            { label: 'Passed policy rules', value: s.passRules },
            { label: 'Cleared by model', value: s.passBoth },
            { label: 'Auto-approved', value: s.approved },
          ]} />
        </Card>
        <Card title="Risk band distribution" subtitle="Band sets the interest rate; footer shows actual default rate">
          <BandChart bands={s.bands} />
        </Card>
      </div>

      <div className="grid-2 wide-left">
        <Card title="Applications trend" subtitle="14 days ending 30 Nov 2026">
          <TrendChart days={s.days} />
        </Card>
        <Card title="Model metrics" subtitle={`Logistic regression · ${trainSize} train / ${testSize} test · decision threshold ${metrics.threshold.toFixed(2)}`}>
          <div className="metric-grid">
            <div><span className="muted xsmall">Accuracy</span><b className="mono">{pct(metrics.accuracy)}</b></div>
            <div><span className="muted xsmall">Precision</span><b className="mono">{pct(metrics.precision)}</b></div>
            <div><span className="muted xsmall">Recall</span><b className="mono">{pct(metrics.recall)}</b></div>
            <div><span className="muted xsmall">AUC</span><b className="mono">{metrics.auc.toFixed(3)}</b></div>
          </div>
          <div className="metrics-split">
            <Confusion c={metrics.confusion} />
            <div className="loss-box">
              <span className="muted xsmall">Training log-loss</span>
              <LossCurve history={model.lossHistory} />
              <span className="mono xsmall">{model.lossHistory[0].toFixed(3)} → {model.lossHistory.at(-1).toFixed(3)} in {model.epochs} epochs</span>
            </div>
          </div>
        </Card>
      </div>

      <Card title="What the model learned" subtitle="Coefficients on standardised features: log-odds change per 1 standard deviation">
        <DivergingBars items={coefs.map((c) => ({ key: c.key, label: c.label, value: c.weight }))} />
      </Card>
    </div>
  );
}
