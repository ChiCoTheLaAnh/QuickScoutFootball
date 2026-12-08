# Phase 8.3 production implementation plan

**Direction.** Football-native Analytics. Default entry is Overview in Cobalt Blue light. Independent analytics remains available without a brief. Recruitment applies the same evidence to a defined brief and shortlist.

**Starting scope.** The existing 152-player public 2017/18 release. The broader research cohort, modern data, new valuation work, and scoped ingestion changes remain outside this implementation. Phase 8.3C integrated validated arbitrary-target similarity for the released cohort. This plan starts after independent review and separate implementation approval.

## Essential work in dependency order

| Order | Production work | Reuse and acceptance |
| --- | --- | --- |
| 1 · Shell and tokens | Shared light cobalt tokens, original football-native header, Analytics / Recruitment / Resources navigation and compact section links. | Extend existing [app shell](../../app/layout.tsx) and recruitment styles with scoped tokens. Keyboard navigation reaches every area without a brief. Baseline URLs and separate historical cases retain their behavior. |
| 2 · Identity and route state | Create compact player identity rows/cards showing name, season, historical club(s), competition, and supported positional label. Use initials or neutral placeholders. Version the shared analytic route state for selected players, filters, metrics and axes, with browser history for navigable context and session-only scouting notes. | Reuse [public release identities](../../src/lib/recruitment/wyscout.ts) and [cohort filter helpers](../../src/lib/recruitment/cohort.ts). Define URL and session precedence for back/forward, a direct link and reload. Retirement of any existing route is a separate decision. |
| 3 · Overview and Explorer | Add coverage-led Overview with leaders, performance scatter and reference distribution. Extend Explorer with multi-metric column configuration, sortable values, exposure, competition and search, and shared comparison/shortlist actions. | Start from the [existing Explorer](../../app/dashboard/recruitment/explorer/Explorer.tsx) and [Data Lab analytics](../../app/dashboard/recruitment/lab/analytics.ts). Keep filter populations separate from metric reference denominators and track omitted observations. Use actual supported historical data only. |
| 4 · Profiles and comparison | Provide a compact identity header, observed measures and percentiles, coverage and gaps, and published similarity when available. Add clear comparison selection, accessible legends and side-by-side raw and percentile values with the radar as a complement. | Reuse the [published study components](../../app/dashboard/recruitment/study/StudyWorkspace.tsx) and existing Explorer comparison. Use redundant color, dash and text identifiers. Incomplete profiles retain comparable raw rows and omit unsupported chart geometry. |
| 5 · Data Lab | Extend preset and custom XY charts with numerical axes, metric units, pointer tooltips and equivalent keyboard selection, linked player inspector, reference median and distributions. | Reuse [Data Lab workspace](../../app/dashboard/recruitment/lab/LabWorkspace.tsx). Test identical reference geometry and medians before and after a candidate filter. Preserve nulls, point identity, and left/right axes through route transitions. |
| 6 · Recruitment integration and accessibility | Connect brief, discovery, shared profile/comparison and shortlist within the production shell. Retain standalone analysis. Exercise dense responsive layouts and basic screen-reader navigation on each major route. | Build on the existing [decision board](../../app/dashboard/recruitment/DecisionBoard.tsx) and accessible interaction patterns verified in the isolated prototype. Run app, artifact and benchmark regressions, both desk/mobile journeys and independent workflow testing before release. |

**Evidence contract.** Keep the public dataset and attribution via the existing verified loader. Restrict the 75-observation and 95% display policy to the studied reference. Preserve observed zero, unavailable values, denominator labels, source period, historical affiliations and pooled season metrics. Report similarity as measured style distance and retain the frozen Salah study and fixed 151-profile complete-case fit for Similarity Discovery. Keep frozen Salah and synthetic V3 release checks as regression gates. [Statistical validation](../data/V5_STATISTICAL_FOUNDATION.md)

Phase 8.3D.3 verifies the integrated Analytics journeys and manual release gates. [Release-readiness record](V5_RELEASE_READINESS.md)

## Optional enhancements after essentials

- Rights-cleared player portraits and club crests with documented attribution and retention approval. Initials and neutral marks cover missing or unlicensed assets.
- Pitch or role-location visualizations when supported by measured football data, with geometry and scope documented. Broad publisher labels alone cannot support placement.
- Denser comparison annotations, custom layouts and exports after accessibility, policy and distribution-rights review. Mobile result rows may benefit from a progressive disclosure treatment if user testing confirms friction with horizontal tables.
- Optional dark refinement after the light shell lands. Keep live scores, news and fixtures outside the scope.

**Release checks.** Reproduce both approved tasks across supported widths and keyboard navigation, verify result persistence and frozen references, and obtain independent scout and accessibility feedback before setting production defaults beyond the approved design direction. No production work is included in Phase 8.2B.
