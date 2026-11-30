import { mulberry32, gaussian } from '../lib/prng.js';
import { computeFoir, BASE_RATE } from '../ml/policy.js';

const FIRST = ['Aarav', 'Vivaan', 'Aditya', 'Ishaan', 'Arjun', 'Reyansh', 'Kabir', 'Rohan', 'Karthik', 'Siddharth',
  'Ananya', 'Diya', 'Priya', 'Meera', 'Kavya', 'Isha', 'Riya', 'Sneha', 'Lakshmi', 'Pooja', 'Rahul', 'Vikram',
  'Nikhil', 'Harsh', 'Farhan', 'Imran', 'Neha', 'Tanvi', 'Shreya', 'Aisha', 'Manoj', 'Suresh', 'Deepa', 'Divya',
  'Arnav', 'Yash', 'Gaurav', 'Swati', 'Nandini', 'Varun'];
const LAST = ['Sharma', 'Verma', 'Iyer', 'Reddy', 'Nair', 'Patel', 'Gupta', 'Khan', 'Singh', 'Das', 'Menon',
  'Rao', 'Joshi', 'Mehta', 'Kulkarni', 'Banerjee', 'Pillai', 'Chopra', 'Shetty', 'Bhat', 'Mishra', 'Agarwal'];

// purpose -> [weight, tenure options, new EMI as share of monthly income [min, max]]
const PURPOSES = {
  Home: [0.18, [120, 180, 240], [0.2, 0.7]],
  Vehicle: [0.2, [36, 48, 60, 84], [0.08, 0.35]],
  Personal: [0.24, [12, 24, 36, 48], [0.06, 0.4]],
  Education: [0.12, [60, 84, 120], [0.08, 0.35]],
  Business: [0.16, [24, 36, 60], [0.1, 0.45]],
  Medical: [0.1, [12, 24, 36], [0.05, 0.3]],
};
export const PURPOSE_NAMES = Object.keys(PURPOSES);

const sigmoid = (z) => 1 / (1 + Math.exp(-z));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * Synthetic applicants. Each is labelled `defaulted` by a hidden formula plus
 * noise; the model never sees this formula, only the resulting labels.
 */
export function generateApplicants(n = 400, seed = 42) {
  const r = mulberry32(seed);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const pickPurpose = () => {
    let u = r();
    for (const [k, [w]] of Object.entries(PURPOSES)) { if ((u -= w) <= 0) return k; }
    return 'Personal';
  };
  const out = [];
  for (let i = 0; i < n; i++) {
    const u = r();
    const employment = u < 0.55 ? 'salaried' : u < 0.8 ? 'self-employed' : 'gig';
    const age = 22 + Math.floor(r() * 38);
    const maxYrs = Math.max(0.2, age - 21);
    let yearsEmployed = employment === 'gig' ? r() * 4 : r() * Math.min(maxYrs, 18);
    yearsEmployed = Math.max(0.1, Math.round(Math.min(yearsEmployed, maxYrs) * 10) / 10);
    const baseInc = { salaried: 62000, 'self-employed': 75000, gig: 28000 }[employment];
    const monthlyIncome = Math.round((baseInc * Math.exp(0.45 * gaussian(r) + 0.02 * Math.min(yearsEmployed, 15))) / 500) * 500;
    const creditScore = Math.round(clamp(705 + 65 * gaussian(r) - (employment === 'gig' ? 35 : 0) + 3 * Math.min(yearsEmployed, 10), 300, 900));
    const purpose = pickPurpose();
    const [, tenures, [lo, hi]] = PURPOSES[purpose];
    const tenureMonths = pick(tenures);
    // Size the loan from the EMI the applicant is targeting (annuity formula at the base rate).
    const targetEmi = monthlyIncome * (lo + r() * (hi - lo));
    const mr = BASE_RATE / 1200;
    const loanAmount = Math.max(25000, Math.round((targetEmi * (1 - Math.pow(1 + mr, -tenureMonths))) / mr / 5000) * 5000);
    const emiShare = r() < 0.3 ? 0 : 0.04 + 0.22 * r() + (r() < 0.15 ? 0.2 : 0);
    const existingEmi = Math.round((monthlyIncome * emiShare) / 500) * 500;
    const dependents = r() < 0.06 ? 5 : Math.floor(r() * 5);
    const daysAgo = Math.floor(r() * 14);
    const app = {
      id: `CL-${10001 + i}`,
      name: `${pick(FIRST)} ${pick(LAST)}`,
      age, employment, yearsEmployed, monthlyIncome, creditScore, existingEmi,
      loanAmount, tenureMonths, purpose, dependents, daysAgo,
    };
    // Hidden ground truth (never exposed to the model).
    const foir = computeFoir(app);
    const lti = loanAmount / (monthlyIncome * 12);
    const z = -1.4
      - 0.016 * (creditScore - 700)
      + 5.0 * (foir - 0.4)
      + 0.25 * (lti - 3)
      - 0.2 * Math.min(yearsEmployed, 10)
      + 0.22 * dependents
      + (employment === 'gig' ? 0.55 : employment === 'self-employed' ? 0.2 : 0)
      + 0.7 * gaussian(r);
    app.defaulted = r() < sigmoid(z) ? 1 : 0;
    out.push(app);
  }
  return out;
}
