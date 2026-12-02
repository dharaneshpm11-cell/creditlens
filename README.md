# CreditLens

**Live demo:** https://creditlens-omega.vercel.app

AI-powered loan eligibility and risk assessment dashboard. A logistic regression model is trained in the browser on 400 synthetic applicants, and a written credit policy combines its default probability with five hand-set rules to reach **Approve / Manual review / Decline**.

Frontend only: Vite + React 18 + lucide-react. No backend, database or API keys. Charts are hand-written SVG. All data comes from a seeded PRNG (Mulberry32, seed 42), so every run shows the same numbers.

## Run

Requires Node 18+ (tested on Node 24).

```powershell
npm install
```

```powershell
npm run dev
```

Open the URL Vite prints (default http://localhost:5173).

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm test` | 17 `node --test` tests for `policy.js` and `logistic.js` |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run report` | Print every metric quoted in the docs, computed by the app's own code |

## Deploy

The build is static files (`base: './'` in `vite.config.js`, so it works from any sub-path).

- **Netlify / Vercel:** build command `npm run build`, output directory `dist`.
- **GitHub Pages:** run `npm run build` and publish the `dist/` folder (for example with the `gh-pages` branch or an Actions workflow).
- **Any web server:** copy `dist/` to the web root.

No environment variables or secrets are needed.

## Project layout

```
src/
  data/applicants.js   400 synthetic applicants + hidden default label
  ml/logistic.js       logistic regression, gradient descent, metrics (no libraries)
  ml/features.js       7 model features (FOIR, loan/income, flags); age is shown but not used
  ml/policy.js         rules, risk bands, EMI, written decision policy (pure functions)
  ml/pipeline.js       train 80% / test 20%, score every applicant
  lib/memo.js          rule-based underwriter memo (string template)
  lib/format.js        INR formatting, safe localStorage
  components/          cards, badges, drawer, score ring, SVG charts
  pages/               Dashboard, Applications, Assess
tests/                 node:test suites
scripts/report.js      prints the numbers used in PROJECT_REPORT.md and DEMO_SCRIPT.md
```

## Results (seed 42, from `npm run report`)

Test set of 80 applicants, threshold 0.50: accuracy 87.5%, precision 75.0%, recall 42.9%, AUC 0.883. Portfolio: 235 approved (58.8%), 120 manual review, 45 declined.

See [PROJECT_REPORT.md](PROJECT_REPORT.md) and [DEMO_SCRIPT.md](DEMO_SCRIPT.md).
