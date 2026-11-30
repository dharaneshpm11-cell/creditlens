# CreditLens: Project Report

*AI for Finance assignment. All numbers below were produced by `npm run report` (seed 42) and match what the app shows.*

## 1. Problem

Lenders must decide quickly whether to lend, at what price, and why. Pure rule books are transparent but blunt; pure ML scores are sharper but hard to justify to a customer or regulator. CreditLens shows how the two can work together: a trained model estimates the probability of default (PD), a written policy applies hand-set rules, and the final decision is the stricter of the two, with every reason shown.

## 2. Architecture

Everything runs in the browser. No server, database or API key.

```
Mulberry32 PRNG (seed 42)
   └─ data/applicants.js ── 400 applicants + hidden "defaulted" label
        └─ ml/features.js ── 7 features (credit score, FOIR, loan/income, years employed,
        │                     dependents, gig flag, self-employed flag); age is not used
        └─ ml/logistic.js ── standardise → gradient descent (800 epochs) on 320 rows
        │                     → metrics on 80 held-out rows
        └─ ml/policy.js ──── 5 rules + risk bands + EMI + written decision policy
             └─ pipeline.js ─ scores all 400 → React pages
                                 Dashboard · Applications · Assess
```

The model is trained when the app loads (a skeleton shows while it fits). Underwriter Approve/Decline choices are kept in React state and `localStorage` (wrapped in try/catch).

## 3. AI and decision components

| Component | Technique | Trained or hand-set | Decides or explains |
| --- | --- | --- | --- |
| Default model | Logistic regression, batch gradient descent, L2 = 0.001, standardised features | Trained (320 applicants) | Decides: PD drives the model verdict and the risk band |
| Risk bands and pricing | PD thresholds 10% / 25% / 45% mapped to 10.5% / 12.5% / 15.5% / 19% p.a. | Hand-set | Decides the interest rate and EMI |
| Policy rules | 5 rules with points (FOIR > 50%, score < 650, loan > 5x annual income, employed < 1 yr, dependents ≥ 4) | Hand-set | Decides: rule verdict (≥ 20 pts review, ≥ 50 pts decline) |
| Final decision | Stricter of rule verdict and model verdict | Hand-set | Decides |
| Coefficient bars | Learned weights per 1 standard deviation | Trained | Explains globally |
| Per-applicant drivers | weight × standardised value for each feature | Trained | Explains locally |
| Underwriter memo | String template filled from computed signals ("Rule-based memo") | Hand-set | Explains |

## 4. Features

- **Dashboard:** KPI cards (Applications, Approval rate, Avg default probability, Model AUC), approval funnel, risk band distribution with actual default rate per band, 14-day applications trend, model metrics with confusion matrix and loss curve, and coefficient bars ("What the model learned").
- **Applications:** searchable table with Decision, Risk band and Employment filters and pagination. Clicking a row opens a drawer with score ring, PD, rules vs model side by side, reasons with points, per-applicant model drivers, EMI breakdown and Approve/Decline underwriter buttons that persist.
- **Assess:** form with three presets ("Salaried prime", "Gig worker high EMI", "Thin credit file"), a Score button, score ring, rules vs model, reasons, drivers, EMI breakdown and an underwriter memo labelled "Rule-based memo".
- Dark and light themes via CSS variables, responsive down to phone width, skeleton and empty states, keyboard-accessible rows and drawer (Esc closes).

## 5. Benefits

- **Explainable:** every decision lists the rules that fired with points, the model PD, and the features that pushed it.
- **Two lines of defence:** rules catch policy breaches the model may score leniently, and the model catches combined weak signals no single rule flags.
- **Risk-based pricing:** EMI uses a rate fixed by the risk band, so riskier borrowers pay more.
- **Reproducible:** seeded data and split mean identical results on every run; numbers in this report can be regenerated with one command.
- **Zero infrastructure:** static site, no keys or backend.

## 6. Measured results

**Data:** 400 applicants (235 salaried, 99 self-employed, 66 gig); observed default rate 16.3%. Split 320 train / 80 test.

**Model on the 80-applicant test set (threshold 0.50):**

| Metric | Value |
| --- | --- |
| Accuracy | 87.5% |
| Precision | 75.0% |
| Recall | 42.9% |
| AUC | 0.883 |
| Confusion | TP 6, FP 2, TN 64, FN 8 |
| Training log-loss | 0.693 → 0.336 over 800 epochs |

Threshold search on the same test set: 0.35 gave precision 75.0% / recall 64.3%, and 0.40 gave 80.0% / 57.1%. Neither reached the target of recall above 70% with precision above 55%, so the decision threshold stays at 0.50.

**Learned coefficients** (log-odds per 1 std): FOIR +0.764, Credit score −0.708, Years employed −0.483, Gig worker +0.400, Self-employed +0.390, Loan / annual income +0.312, Dependents +0.237. Every sign matches the data-generating formula. Age was removed from the model because it has no effect in the formula (an earlier version learned a spurious negative weight from its correlation with years employed); it is still shown on the form and in the table.

**Portfolio decisions:** Approve 235 (58.8%), Manual review 120, Decline 45. Average PD 16.0%.

**Funnel:** 400 received → 379 passed policy rules → 355 cleared by model → 235 auto-approved.

**Bands are well ordered** (actual default rate rises with band):

| Band | Applicants | Rate p.a. | Actual default |
| --- | --- | --- | --- |
| Low | 212 | 10.5% | 4.7% |
| Medium | 106 | 12.5% | 13.2% |
| High | 46 | 15.5% | 37.0% |
| Very high | 36 | 19% | 66.7% |

**Rules vs model:** they agree on 288 of 400 applicants; rules are stricter on 70, the model on 42. Rule fire counts: dependents 91, FOIR 87, score 62, employment 55, loan multiple 5.

**Tests:** 17 `node:test` tests pass, covering rule boundaries (650 score, exactly 5x income, exactly 50% FOIR, 1 year, 4 dependents), verdict and band thresholds, EMI formula, monotonically decreasing loss, coefficient signs, AUC edge cases and split determinism.

## 7. Limitations

- **Synthetic data:** applicants and labels come from a formula plus noise. Metrics show the pipeline works, not that it would work on real borrowers.
- **Small test set:** 80 applicants (14 defaulters), so precision and recall move a lot with one or two cases.
- **Low recall at the chosen threshold:** at 0.50 the model catches 6 of 14 test defaulters (recall 42.9%). Lower thresholds were tested (0.35: recall 64.3%; 0.40: recall 57.1%) but none reached recall above 70% with precision above 55%, so 0.50 was kept. In the live policy this is partly offset because any PD of 20% or more already triggers Manual review.
- **Linear model:** logistic regression cannot capture interactions unless they are engineered.
- **No auth, audit trail or backend:** underwriter decisions live only in one browser's `localStorage`.
- **No fairness testing:** age and employment type are model inputs; a real lender would need to review these for disparate impact and regulatory fit.
- **Fixed policy thresholds:** rule points and cut-offs are hand-set, not optimised for profit or loss.

## 8. Future work

- Train and validate on real, anonymised bureau data with time-based splits and calibration checks.
- Add gradient-boosted trees with SHAP explanations and compare to the logistic baseline.
- Fairness metrics (approval and error rates by group) and reason codes aligned with adverse-action rules.
- A backend with authentication, role-based access and an immutable decision log.
- Tune thresholds against expected loss and portfolio return; add what-if sliders on the Assess page.

## 9. Conclusion

CreditLens combines a model that is actually trained and tested (AUC 0.883 on held-out data) with a transparent rule book, and makes the final call by taking the stricter of the two. Risk bands separate defaulters cleanly (4.7% actual default in Low vs 66.7% in Very high), and every decision comes with reasons, a priced EMI and a written memo. Because everything runs in the browser from a fixed seed, the whole system can be audited and reproduced in seconds.
