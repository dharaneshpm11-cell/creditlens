import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emi, evaluateRules, ruleVerdict, modelVerdict, decide, riskBand, assess, computeFoir } from '../src/ml/policy.js';

const base = {
  age: 35, employment: 'salaried', yearsEmployed: 5, monthlyIncome: 100000, creditScore: 760,
  existingEmi: 0, loanAmount: 1000000, tenureMonths: 120, purpose: 'Home', dependents: 1,
};
const codes = (app) => evaluateRules(app).map((r) => r.code);

test('EMI matches the standard formula and handles edge cases', () => {
  assert.ok(Math.abs(emi(100000, 12, 12) - 8884.88) < 0.01);
  assert.equal(emi(120000, 0, 12), 10000);
  assert.equal(emi(0, 12, 12), 0);
  assert.equal(emi(100000, 12, 0), 0);
});

test('clean applicant fires no rules and is approved at low pd', () => {
  assert.deepEqual(codes(base), []);
  const r = assess(base, 0.05);
  assert.equal(r.decision, 'Approve');
  assert.equal(r.band, 'Low');
  assert.equal(r.rate, 10.5);
});

test('credit score boundary: 650 passes, 649 fires', () => {
  assert.ok(!codes({ ...base, creditScore: 650 }).includes('R2_SCORE'));
  assert.ok(codes({ ...base, creditScore: 649 }).includes('R2_SCORE'));
});

test('loan multiple boundary: exactly 5x annual income passes, above fires', () => {
  assert.ok(!codes({ ...base, loanAmount: 6000000, tenureMonths: 360 }).includes('R3_LTI'));
  assert.ok(codes({ ...base, loanAmount: 6000001, tenureMonths: 360 }).includes('R3_LTI'));
});

test('FOIR boundary: exactly 50% passes, just above fires', () => {
  const newEmi = emi(base.loanAmount, 11, base.tenureMonths);
  const atLimit = { ...base, existingEmi: 50000 - newEmi };
  assert.ok(Math.abs(computeFoir(atLimit) - 0.5) < 1e-9);
  assert.ok(!codes({ ...atLimit, existingEmi: atLimit.existingEmi - 1e-6 }).includes('R1_FOIR'));
  assert.ok(codes({ ...atLimit, existingEmi: atLimit.existingEmi + 1 }).includes('R1_FOIR'));
});

test('employment and dependents boundaries', () => {
  assert.ok(!codes({ ...base, yearsEmployed: 1 }).includes('R4_EMPLOYMENT'));
  assert.ok(codes({ ...base, yearsEmployed: 0.9 }).includes('R4_EMPLOYMENT'));
  assert.ok(!codes({ ...base, dependents: 3 }).includes('R5_DEPENDENTS'));
  assert.ok(codes({ ...base, dependents: 4 }).includes('R5_DEPENDENTS'));
});

test('verdict thresholds for rules and model', () => {
  assert.equal(ruleVerdict(19), 'Approve');
  assert.equal(ruleVerdict(20), 'Manual review');
  assert.equal(ruleVerdict(49), 'Manual review');
  assert.equal(ruleVerdict(50), 'Decline');
  assert.equal(modelVerdict(0.1999), 'Approve');
  assert.equal(modelVerdict(0.2), 'Manual review');
  assert.equal(modelVerdict(0.45), 'Decline');
});

test('final decision is the stricter of rules and model', () => {
  assert.equal(decide(0, 0.6), 'Decline');
  assert.equal(decide(55, 0.01), 'Decline');
  assert.equal(decide(25, 0.05), 'Manual review');
  assert.equal(decide(0, 0.05), 'Approve');
});

test('risk band boundaries set the interest rate', () => {
  assert.equal(riskBand(0.0999).band, 'Low');
  assert.equal(riskBand(0.1).band, 'Medium');
  assert.equal(riskBand(0.25).band, 'High');
  assert.equal(riskBand(0.45).band, 'Very high');
  assert.equal(riskBand(0.99).rate, 19);
});
