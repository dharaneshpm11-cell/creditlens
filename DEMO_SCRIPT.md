# CreditLens: 2-Minute Demo Script

*Start with `npm run dev`, open the app on **Dashboard** in dark mode. Numbers are from seed 42 and match the screen.*

| Time | Screen and action | Say |
| --- | --- | --- |
| **0:00–0:15** | **Dashboard**, top KPI cards | "This is CreditLens, a loan risk dashboard. It has scored **400** applications. The approval rate is **58.8%**, the average default probability is **16.0%**, and the model's AUC is **0.883**. The model was trained in this browser, just now, with no server." |
| **0:15–0:35** | Point at **Approval funnel**, then **Risk band distribution** | "The funnel shows the written policy step by step: 400 received, **379** passed the policy rules, **355** cleared by the model, **235** auto-approved. Each risk band sets the interest rate. The footer proves the bands work: only **4.7%** of Low-band applicants actually defaulted, against **66.7%** in Very high." |
| **0:35–0:55** | Scroll to **Model metrics** and **What the model learned** | "On 80 held-out applicants, at a decision threshold of 0.50, the model gets **87.5%** accuracy, **75.0%** precision and **42.9%** recall. The confusion matrix shows 6 defaults caught and 8 missed, which is why any PD above 20% also goes to manual review. The training loss falls from 0.693 to 0.336. The coefficient bars show what it learned: FOIR pushes risk up the most, credit score and years employed pull it down." |
| **0:55–1:15** | Click **Applications** in the sidebar. Choose **Decline** in the **All decisions** filter, then reset it. Click the first row, **Rohan Rao** | "Every application is searchable and filterable by decision, risk band and employment. Clicking a row opens the drawer: score ring, default probability, and **Rules vs model** side by side, then the reasons with their points, the model drivers, and the EMI." |
| **1:15–1:25** | In the drawer press **Approve**, then **Esc** | "An underwriter can approve or decline. It's saved in this browser, so it survives a refresh." |
| **1:25–1:50** | Click **Assess**. Click the **Gig worker high EMI** preset, then **Score** | "Now a new applicant. The gig worker preset scores **29 out of 100**, with a **70.6%** default probability, Very high band, priced at **19%** with an EMI of **₹14,662**. Two rules fire, FOIR above 50% and credit score under 650, for **55 points**. Rules say Decline, the model says Decline, so the decision is **Decline**." |
| **1:50–2:00** | Click **Thin credit file**, then **Score**. Point at the **Rule-based memo** tag | "This thin-file applicant shows why we keep both. The model alone says Approve at **8.1%** PD, but the rules score **40 points** and send it to **Manual review**. The memo below is written from a template using these numbers, which is why it's labelled Rule-based memo. That's CreditLens." |

**Backup lines if asked**

- *Is the data real?* No, it's synthetic, generated from a fixed seed with a hidden default formula plus noise. The model only sees the labels.
- *Does the model use age?* No. Age is shown on the form and in the table, but it was removed from the model because it has no effect in the data-generating formula.
- *Salaried prime preset?* Score **98**, PD **2.1%**, Low band at **10.5%**, EMI **₹34,943**, no rules fired, Approve.
