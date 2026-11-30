import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trainLogistic, predictProba, rocAuc, evaluate, trainTestSplit, fitScaler } from '../src/ml/logistic.js';
import { buildModel } from '../src/ml/pipeline.js';
import { generateApplicants } from '../src/data/applicants.js';

const bundle = buildModel();
const w = (key) => bundle.coefs.find((c) => c.key === key).weight;

test('data is deterministic and has the required fields', () => {
  const a = generateApplicants(400, 42), b = generateApplicants(400, 42);
  assert.equal(a.length, 400);
  assert.deepEqual(a, b);
  for (const k of ['id', 'name', 'age', 'employment', 'yearsEmployed', 'monthlyIncome', 'creditScore', 'existingEmi', 'loanAmount', 'tenureMonths', 'purpose', 'dependents', 'defaulted'])
    assert.ok(k in a[0], k);
  assert.ok(a.every((x) => x.creditScore >= 300 && x.creditScore <= 900));
});

test('training loss decreases', () => {
  const h = bundle.model.lossHistory;
  assert.ok(Math.abs(h[0] - Math.log(2)) < 1e-9, 'starts at ln 2 with zero weights');
  assert.ok(h.at(-1) < h[0] * 0.8);
  for (let i = 1; i < h.length; i++) assert.ok(h[i] <= h[i - 1] + 1e-12, `loss rose at epoch ${i}`);
});

test('coefficient signs make sense', () => {
  assert.ok(w('creditScore') < 0, 'higher credit score lowers risk');
  assert.ok(w('foir') > 0, 'higher FOIR raises risk');
  assert.ok(w('yearsEmployed') < 0, 'longer employment lowers risk');
  assert.ok(w('isGig') > 0, 'gig work raises risk');
});

test('model beats chance on the held-out 20%', () => {
  assert.equal(bundle.testSize, 80);
  assert.equal(bundle.trainSize, 320);
  assert.ok(bundle.metrics.auc > 0.75, `AUC ${bundle.metrics.auc}`);
  const c = bundle.metrics.confusion;
  assert.equal(c.tp + c.fp + c.tn + c.fn, 80);
});

test('AUC: perfect, inverted and tied rankings', () => {
  assert.equal(rocAuc([0, 0, 1, 1], [0.1, 0.2, 0.8, 0.9]), 1);
  assert.equal(rocAuc([0, 0, 1, 1], [0.9, 0.8, 0.2, 0.1]), 0);
  assert.equal(rocAuc([0, 1, 0, 1], [0.5, 0.5, 0.5, 0.5]), 0.5);
});

test('evaluate computes precision, recall and confusion correctly', () => {
  const m = evaluate([1, 1, 0, 0], [0.9, 0.2, 0.6, 0.1], 0.5);
  assert.deepEqual(m.confusion, { tp: 1, fp: 1, tn: 1, fn: 1 });
  assert.equal(m.accuracy, 0.5);
  assert.equal(m.precision, 0.5);
  assert.equal(m.recall, 0.5);
});

test('split is 80/20, disjoint and deterministic', () => {
  const s = trainTestSplit(400, 0.2, 7);
  assert.equal(s.test.length, 80);
  assert.equal(new Set([...s.train, ...s.test]).size, 400);
  assert.deepEqual(s, trainTestSplit(400, 0.2, 7));
});

test('learns a separable toy problem and scaler handles constant columns', () => {
  const X = [], y = [];
  for (let i = 0; i < 100; i++) { X.push([i, 5]); y.push(i >= 50 ? 1 : 0); }
  assert.equal(fitScaler(X).std[1], 1);
  const m = trainLogistic(X, y, { epochs: 500, lr: 0.5 });
  assert.ok(predictProba(m, [90, 5]) > 0.9);
  assert.ok(predictProba(m, [10, 5]) < 0.1);
});
