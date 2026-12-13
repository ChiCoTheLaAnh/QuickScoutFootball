# QuickScout Football V5 release candidate

## Portfolio description

QuickScout Football is a historical scouting workbench built with Next.js, TypeScript and React. It turns reproducible event-derived measurements into a workflow for exploring players, evaluating statistical neighbors and preparing a video-review shortlist. A scout can inspect the evidence behind a ranking and record the questions that still need footage or live scouting.

## System architecture

```mermaid
flowchart LR
    Release["Versioned historical JSON"] --> Pages["Next.js historical routes"]
    Pages --> Browser["Overview, Explorer, Profile, Comparison, Data Lab"]
    Pages --> Similarity["TypeScript similarity adapter"]
    Similarity --> Brief["Recruitment brief and candidate evidence"]
    Browser --> Brief
    Brief <--> Session["Browser tab session storage"]
    Seed["Seed fixture"] --> API["Separate legacy recommender API"]
    DB["Optional Supabase"] --> API
    DB --> DBT["Separate dbt analytics operations"]
    Synthetic["Fictional V3 fixture"] --> Demo["Synthetic workspace"]
```

Historical pages use the committed artifact. Brief notes, saved criteria and comparison choices stay in browser session storage. The separate recommender uses seed fallback or optional Supabase. Provider sync, Airflow orchestration, dbt operations and synthetic acquisition experiments retain their existing gates and documentation. [Infrastructure status](../../PROJECT_STATUS.md)

## Data pipeline

```mermaid
flowchart LR
    Source["Seven version-pinned Wyscout inputs"] --> Validate["Verify input hashes and reconcile match evidence"]
    Validate --> Profile["Aggregate event counts and exposure into 2,571 profiles"]
    Profile --> Cohort["Select 152 historical wide-forward profiles"]
    Cohort --> Release["Freeze attributed dashboard JSON"]
    Release --> Fit["Fit seven measurements on 151 complete profiles"]
    Fit --> Rank["Pairwise weighted distance and contributions"]
    Rank --> Filter["Filter candidates while retaining overall rank"]
    Profile --> Check["Independent Python and TypeScript parity"]
    Release --> Check
```

Source files and the broad research profiles stay outside the product surface. The public historical output carries source attribution and records QuickScout's transformations. [Input versions](../../research/wyscout2017/sources.json) · [Publication scope](../data/V5_PUBLIC_SIMILARITY_VALIDATION.md#publication-evidence)

## Statistical methodology

The 2017/18 domestic match events cover England, France, Germany, Italy and Spain. The published cohort requires at least 1,200 reliable regulation minutes, 100 qualifying attacking-half action origins and a 60% wide-origin share. Club and competition filters match historical stints. Performance pools the eligible season activity.

The model standardizes seven observed features using population means and standard deviations from 151 complete profiles. Six categories contribute equally to weighted Euclidean distance. Non-penalty shots and shots on target each receive one-twelfth of the total weight and share the shooting category. Each contribution is its feature weight multiplied by the squared standardized gap. Candidate filters run after fitting and ranking. A missing value stays unavailable. Raheem Sterling's non-penalty goals are withheld due to unresolved score reconciliation, so his other six observations remain available for performance review. [Definitions, fit statistics and tolerances](../data/V5_PUBLIC_SIMILARITY_VALIDATION.md#data-lineage-and-method)

## Historical case study

**Question.** Which 2017/18 wide forwards deserve video review for a historical Salah replacement brief?

Salah recorded 31 non-penalty league goals. The published six-category distance ranked Cristiano Ronaldo, Maximilian Philipp and Memphis Depay closest. Ronaldo's scoring rate was close to Salah's alongside higher shot volume. Luis Muriel moved from 36th by non-penalty goals per 90 to 10th by overall distance. Those gaps motivate a video question about how a player creates shooting opportunities and which possessions explain the volume.

Three alternative calculations retained nine or ten original top-ten players. Lowering wide-origin eligibility from 60% to 50% retained five when the cohort expanded and all ten when restricted to shared eligible players. The comparison helps a scout see how defining the candidate pool affects the shortlist. [Frozen ranking](../../research/wyscout2017/release/README.md) · [Sensitivity study](../../research/wyscout2017/profiling/README.md)

## Three-minute demo

1. **0:00** Open Overview, point out the 2017/18 cohort and follow a metric leader to Profile. Show the metric definition and units.
2. **0:45** Open Similarity with Salah as reference. Inspect a candidate contribution and compare the two profiles. Open Data Lab and inspect the corresponding observations.
3. **1:45** Open Recruitment brief, enter the objective and a minimum-minutes criterion, then compare two candidates and add one to the shortlist. Save a rationale and video question. Reload the tab to show persistence.
4. **2:40** Open the historical study and explain the sensitivity result. Close by identifying the next step, a footage review about receiving and shot creation.

## Screenshots

Captured from the seed-only production build. The brief text and video question are demo entries.

| Overview | Similarity evidence |
| --- | --- |
| ![Performance Overview](evidence/v5-final/overview.png) | ![Similarity evidence](evidence/v5-final/similarity.png) |

| Recruiter's shortlist | Mobile shortlist |
| --- | --- |
| ![Historical shortlist](evidence/v5-final/shortlist.png) | ![Mobile shortlist](evidence/v5-final/shortlist-mobile.png) |

## Evaluation

Base branch at audit start was `f5717cb4bcdfa7d8ee78d4311fb0c6f7491ad43f`. Node 22.23.5 lint, production build and Vitest passed locally with 201 tests passed and three skipped. Two skipped suites require hosted Supabase and a third is the opt-in broad research benchmark. Seven independent statistical foundation unit tests passed. `npm audit --omit=dev` reported zero findings after pinning Next.js 16.5.1 and Zod 4.6.7 and refreshing the production lockfile. The full install audit still reports 15 findings in development tooling, including a critical transitive finding. Record its disposition before release.

Seed-only smoke and all 57 Playwright Chromium tests passed on the production build. A separate desktop and emulated touch walkthrough verified opening a brief with Salah, comparing candidates, returning to the brief, and saving, reloading and removing a shortlist entry. The keyboard skip link worked and axe reported zero violations in the populated brief at both tested widths. This verifies the scripted states and devices listed here.

Independent offline parity on pinned inputs found zero failures and zero rank changes across 22,650 directed pairs, 158,550 feature contributions and 906 filter checks. Maximum absolute agreement errors were approximately 1.78 × 10⁻¹⁵ for distances and 7.99 × 10⁻¹⁵ for contributions. Both frozen hashes matched.

| Artifact | SHA-256 |
| --- | --- |
| Historical Salah release | `08859017c024dd07261808506f801d704e63810b6d92bc7ba677cde5ea30a254` |
| Synthetic V3 fixture | `d0a279644b5a7026a693360ae9507b41b49d0a18f5a2db42af168f8ebc610d46` |

Use `npm run lint`, `npm test`, `npm run build`, then run `npm run start` in a separate terminal. Set `BASE_URL=http://localhost:3000` for smoke and Playwright against the production-mode server. See the [pinned-input parity procedure](../data/V5_PUBLIC_SIMILARITY_VALIDATION.md#reproduction-and-numerical-results) and [prior browser timing evidence](V5_RELEASE_READINESS.md#final-browser-timing-after-the-hydration-fix) for the earlier measured baseline.

## Known limitations and acceptance

- The cohort represents one historical season and selected on-ball event measures. Similarity indicates measured proximity; tactical fit, recruitment outcomes, feasibility and off-ball work require separate evidence.
- Filtering and weights affect interpretation. The workspace uses complete-case similarity, retains observed zeroes, and shows unavailable measurements explicitly.
- Session storage is local to the browser tab. Closing it can discard the brief. When storage is blocked the page keeps the current draft in memory. A standalone report/export is deferred.
- Use the final draft’s head SHA when following the owner protocol. Checks for physical touch, VoiceOver/Safari, NVDA, 200% text scaling, 400% zoom and independent scout evaluation are unresolved. Record platform, commit, steps, observations and severity against the [owner checklist](V5_OWNER_ACCEPTANCE.md#evidence-still-required). Prior intermittent browser findings also need owner disposition.
- Exact-head hosted CI runs on pushes to the candidate branch. Review its result on the draft PR alongside independent PR review and the owner acceptance record. Git deployment is disabled for the candidate branch and main. Production target is `dpl_7VawDj9q8pjZXMVAhe7qKG13G97e`. Merge and deployment each require owner authorization.

## Release recommendation

Keep the candidate in draft until owner and independent acceptance, review of the remaining development audit findings, and disposition of the earlier intermittent browser findings. Use the PR to record exact-head hosted CI and independent review. Preserve the production alias until the owner separately authorizes release.

## Deferred roadmap

StatsBomb WSL acquisition and registration, SkillCorner tracking research, modern Premier League acquisition, other datasets/providers/models, valuation and recruitment grades remain frozen for V5. Existing research and operations materials remain in the repository. [Deferred roadmap](../../ROADMAP.md#v5-release-candidate)
