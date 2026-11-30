// Logistic regression in plain JS: standardisation, batch gradient descent
// with L2, train/test split, and evaluation metrics. No libraries.
import { mulberry32 } from '../lib/prng.js';

export const sigmoid = (z) => 1 / (1 + Math.exp(-z));

export function fitScaler(X) {
  const d = X[0].length, n = X.length;
  const mean = Array(d).fill(0), std = Array(d).fill(0);
  for (const row of X) row.forEach((v, j) => (mean[j] += v / n));
  for (const row of X) row.forEach((v, j) => (std[j] += (v - mean[j]) ** 2 / n));
  return { mean, std: std.map((s) => (Math.sqrt(s) > 1e-9 ? Math.sqrt(s) : 1)) };
}

export const standardize = (scaler, x) => x.map((v, j) => (v - scaler.mean[j]) / scaler.std[j]);

export function logLoss(weights, bias, Xs, y, l2 = 0) {
  let loss = 0;
  for (let i = 0; i < Xs.length; i++) {
    const p = clampP(sigmoid(dot(weights, Xs[i]) + bias));
    loss -= y[i] * Math.log(p) + (1 - y[i]) * Math.log(1 - p);
  }
  return loss / Xs.length + (l2 / 2) * weights.reduce((s, w) => s + w * w, 0);
}

export function trainLogistic(X, y, { lr = 0.3, epochs = 800, l2 = 0.001 } = {}) {
  const scaler = fitScaler(X);
  const Xs = X.map((x) => standardize(scaler, x));
  const d = X[0].length, n = X.length;
  const weights = Array(d).fill(0);
  let bias = 0;
  const lossHistory = [logLoss(weights, bias, Xs, y, l2)];
  for (let e = 0; e < epochs; e++) {
    const gw = Array(d).fill(0);
    let gb = 0;
    for (let i = 0; i < n; i++) {
      const err = sigmoid(dot(weights, Xs[i]) + bias) - y[i];
      for (let j = 0; j < d; j++) gw[j] += (err * Xs[i][j]) / n;
      gb += err / n;
    }
    for (let j = 0; j < d; j++) weights[j] -= lr * (gw[j] + l2 * weights[j]);
    bias -= lr * gb;
    lossHistory.push(logLoss(weights, bias, Xs, y, l2));
  }
  return { weights, bias, scaler, lossHistory, epochs, lr, l2 };
}

export function predictProba(model, x) {
  return sigmoid(dot(model.weights, standardize(model.scaler, x)) + model.bias);
}

export function trainTestSplit(n, testRatio = 0.2, seed = 7) {
  const r = mulberry32(seed);
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const nTest = Math.round(n * testRatio);
  return { test: idx.slice(0, nTest), train: idx.slice(nTest) };
}

/** ROC AUC via the rank-sum (Mann-Whitney U) formula, ties averaged. */
export function rocAuc(y, p) {
  const pairs = p.map((v, i) => [v, y[i]]).sort((a, b) => a[0] - b[0]);
  const ranks = Array(pairs.length);
  for (let i = 0; i < pairs.length; ) {
    let j = i;
    while (j + 1 < pairs.length && pairs[j + 1][0] === pairs[i][0]) j++;
    for (let k = i; k <= j; k++) ranks[k] = (i + j) / 2 + 1;
    i = j + 1;
  }
  const nPos = y.filter((v) => v === 1).length, nNeg = y.length - nPos;
  if (!nPos || !nNeg) return NaN;
  const sumPos = pairs.reduce((s, [, lab], i) => s + (lab === 1 ? ranks[i] : 0), 0);
  return (sumPos - (nPos * (nPos + 1)) / 2) / (nPos * nNeg);
}

export function evaluate(y, p, threshold = 0.5) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  y.forEach((t, i) => {
    const pred = p[i] >= threshold ? 1 : 0;
    if (pred && t) tp++; else if (pred && !t) fp++; else if (!pred && !t) tn++; else fn++;
  });
  return {
    threshold,
    accuracy: (tp + tn) / y.length,
    precision: tp + fp ? tp / (tp + fp) : 0,
    recall: tp + fn ? tp / (tp + fn) : 0,
    auc: rocAuc(y, p),
    confusion: { tp, fp, tn, fn },
  };
}

/** Learned weights (log-odds per 1 std of each feature), sorted by magnitude. */
export function coefficients(model, features) {
  return features
    .map((f, j) => ({ key: f.key, label: f.label, weight: model.weights[j] }))
    .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));
}

function dot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
function clampP(p) { return Math.min(1 - 1e-12, Math.max(1e-12, p)); }
