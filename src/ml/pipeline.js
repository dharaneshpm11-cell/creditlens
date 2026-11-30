import { generateApplicants } from '../data/applicants.js';
import { FEATURES, featurize, toVector } from './features.js';
import { trainLogistic, predictProba, trainTestSplit, evaluate, coefficients } from './logistic.js';
import { assess } from './policy.js';

export const THRESHOLD = 0.5; // 0.35 and 0.40 were tested; neither reached recall > 70% with precision > 55%

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Generates data, trains on 80%, evaluates on 20%, scores every applicant. */
export function buildModel({ n = 400, seed = 42 } = {}) {
  const t0 = now();
  const applicants = generateApplicants(n, seed);
  const X = applicants.map((a) => toVector(featurize(a)));
  const y = applicants.map((a) => a.defaulted);
  const { train, test } = trainTestSplit(n, 0.2, 7);
  const model = trainLogistic(train.map((i) => X[i]), train.map((i) => y[i]));
  const testProbs = test.map((i) => predictProba(model, X[i]));
  const metrics = evaluate(test.map((i) => y[i]), testProbs, THRESHOLD);
  const coefs = coefficients(model, FEATURES);
  const scored = applicants.map((a) => ({ ...a, ...scoreApplicant(model, a) }));
  return {
    model, metrics, coefs, scored,
    trainSize: train.length, testSize: test.length,
    defaultRate: y.reduce((s, v) => s + v, 0) / n,
    trainMs: now() - t0,
  };
}

/** Scores one applicant: model pd + policy assessment + per-feature contributions. */
export function scoreApplicant(model, app) {
  const f = featurize(app);
  const x = toVector(f);
  const pd = predictProba(model, x);
  const contributions = FEATURES.map((ft, j) => ({
    key: ft.key, label: ft.label,
    value: model.weights[j] * ((x[j] - model.scaler.mean[j]) / model.scaler.std[j]),
  })).sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  return { ...assess(app, pd), features: f, contributions };
}
