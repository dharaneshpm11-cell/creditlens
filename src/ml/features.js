import { computeFoir } from './policy.js';

export const FEATURES = [
  { key: 'creditScore', label: 'Credit score' },
  { key: 'foir', label: 'FOIR (EMIs / income)' },
  { key: 'loanToIncome', label: 'Loan / annual income' },
  { key: 'yearsEmployed', label: 'Years employed' },
  { key: 'dependents', label: 'Dependents' },
  { key: 'age', label: 'Age' },
  { key: 'isGig', label: 'Gig worker' },
  { key: 'isSelfEmployed', label: 'Self-employed' },
];

export function featurize(a) {
  return {
    creditScore: a.creditScore,
    foir: computeFoir(a),
    loanToIncome: a.loanAmount / (a.monthlyIncome * 12),
    yearsEmployed: a.yearsEmployed,
    dependents: a.dependents,
    age: a.age,
    isGig: a.employment === 'gig' ? 1 : 0,
    isSelfEmployed: a.employment === 'self-employed' ? 1 : 0,
  };
}

export const toVector = (f) => FEATURES.map((x) => f[x.key]);
