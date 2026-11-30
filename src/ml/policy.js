// Policy engine: pure functions only. No model code lives here; the model's
// default probability (pd) is passed in, so rules and model stay independent.

export const BASE_RATE = 11; // % p.a. used to test affordability before pricing

// Risk bands map default probability to a fixed price (annual interest rate).
export const BANDS = [
  { band: 'Low', maxPd: 0.1, rate: 10.5 },
  { band: 'Medium', maxPd: 0.25, rate: 12.5 },
  { band: 'High', maxPd: 0.45, rate: 15.5 },
  { band: 'Very high', maxPd: Infinity, rate: 19.0 },
];

export const THRESHOLDS = {
  foir: 0.5, // fixed obligations / income
  creditScore: 650,
  incomeMultiple: 5, // loan vs annual income
  minYearsEmployed: 1,
  highDependents: 4,
};

export const VERDICTS = ['Approve', 'Manual review', 'Decline'];

/** Equated monthly instalment. Rate is % per annum. */
export function emi(principal, annualRatePct, months) {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePct / 1200;
  if (r === 0) return principal / months;
  const f = Math.pow(1 + r, months);
  return (principal * r * f) / (f - 1);
}

/** FOIR = (existing EMIs + new EMI at the given rate) / monthly income. */
export function computeFoir(app, rate = BASE_RATE) {
  if (!app.monthlyIncome) return Infinity;
  return (app.existingEmi + emi(app.loanAmount, rate, app.tenureMonths)) / app.monthlyIncome;
}

export function riskBand(pd) {
  return BANDS.find((b) => pd < b.maxPd);
}

/** Returns only the rules that fire, each { code, label, points, detail }. */
export function evaluateRules(app) {
  const out = [];
  const foir = computeFoir(app);
  if (foir > THRESHOLDS.foir)
    out.push({ code: 'R1_FOIR', label: 'FOIR above 50%', points: 30,
      detail: `EMIs would take ${(foir * 100).toFixed(1)}% of monthly income (limit 50%).` });
  if (app.creditScore < THRESHOLDS.creditScore)
    out.push({ code: 'R2_SCORE', label: 'Credit score under 650', points: 25,
      detail: `Bureau score ${app.creditScore} is below the 650 floor.` });
  const multiple = app.loanAmount / (app.monthlyIncome * 12);
  if (multiple > THRESHOLDS.incomeMultiple)
    out.push({ code: 'R3_LTI', label: 'Loan above 5x annual income', points: 20,
      detail: `Loan is ${multiple.toFixed(1)}x annual income (limit 5x).` });
  if (app.yearsEmployed < THRESHOLDS.minYearsEmployed)
    out.push({ code: 'R4_EMPLOYMENT', label: 'Employed under 1 year', points: 15,
      detail: `Only ${app.yearsEmployed} years in current employment.` });
  if (app.dependents >= THRESHOLDS.highDependents)
    out.push({ code: 'R5_DEPENDENTS', label: 'High number of dependents', points: 10,
      detail: `${app.dependents} dependents (flag at 4 or more).` });
  return out;
}

/** Written policy, part 1: rule points alone. */
export function ruleVerdict(points) {
  if (points >= 50) return 'Decline';
  if (points >= 20) return 'Manual review';
  return 'Approve';
}

/** Written policy, part 2: model default probability alone. */
export function modelVerdict(pd) {
  if (pd >= 0.45) return 'Decline';
  if (pd >= 0.2) return 'Manual review';
  return 'Approve';
}

/** Written policy, final: the stricter of the rule verdict and the model verdict. */
export function decide(points, pd) {
  const a = VERDICTS.indexOf(ruleVerdict(points));
  const b = VERDICTS.indexOf(modelVerdict(pd));
  return VERDICTS[Math.max(a, b)];
}

/** Full assessment for one applicant given the model's pd. */
export function assess(app, pd) {
  const rules = evaluateRules(app);
  const points = rules.reduce((s, r) => s + r.points, 0);
  const { band, rate } = riskBand(pd);
  const monthly = emi(app.loanAmount, rate, app.tenureMonths);
  const totalPayable = monthly * app.tenureMonths;
  return {
    pd,
    band,
    rate,
    emi: monthly,
    totalPayable,
    totalInterest: totalPayable - app.loanAmount,
    foir: computeFoir(app),
    foirAtRate: computeFoir(app, rate),
    rules,
    points,
    ruleVerdict: ruleVerdict(points),
    modelVerdict: modelVerdict(pd),
    decision: decide(points, pd),
    score: Math.round((1 - pd) * 100),
  };
}
