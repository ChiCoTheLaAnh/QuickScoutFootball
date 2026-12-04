# QuickScout V5 product direction and recruitment workflow

**Platform positioning.** Discover players. Understand performance. Make evidence-backed recruitment decisions.

**Recruitment mission.** From recruitment brief to evidence-backed shortlist.

The approved production identity is **Football-native Analytics**. The architecture is an analytics-first hybrid. Overview and Cobalt Blue light are defaults, with an optional dark palette. Users can evaluate and save players without creating a recruitment brief. The recruitment module applies those analytical views to a sporting question and a shortlist for video review.

## Open the prototype

From the repository root, start a loopback server. Run the evaluation command in a second terminal with the repository Node dependencies and Playwright Chromium installed.

```sh
python3 -m http.server 8766 --bind 127.0.0.1
node research/recruitment-ux/evaluate.cjs
```

[Light Overview, default](http://127.0.0.1:8766/research/recruitment-ux/) · [Optional dark](http://127.0.0.1:8766/research/recruitment-ux/?theme=dark) · [Earlier concept write-up and evidence](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/blob/b12e8558fee94d9eb3ced9e7534896826ed16db0/docs/product/V5_RECRUITMENT_WORKFLOW.md)

## Information architecture

| Area | Entry and surfaces | Context and evidence |
| --- | --- | --- |
| Analytics | Overview → Explorer, player profile, comparison, Similarity Discovery or Data Lab | Dataset, season and positional scope are explicit. Explorer shares competition and exposure filters with Overview. Data Lab dims out-of-scope players while retaining the plotted reference, median and distributions. |
| Recruitment | Brief → Candidate Discovery → shared player profile and evidence → Shortlist → video review | Replacement uses the published Salah comparison. Role-first starts with a broad historical position population and observed performance. Enter from primary nav or from a profile with its player context. |
| Resources | Coverage and methodology, research cases | Coverage labels and links appear where decisions are made. The existing app's Salah research case and synthetic V3 simulation stay separate. |

**Overview.** Leads with the 2017/18 competition scope, coverage, an interactive performance scatter, selectable leaders, and a fixed-reference histogram. Only one dataset, season and positional reference is entitled, so those controls show a single supported option. Links lead to analysis, recruitment and saved work. Recently viewed profiles appear after exploration.

**Shared analysis.** Explorer supports club and name search, competition and minimum minutes, a chosen metric and sort direction, raw values and percentiles, and selection for comparison or shortlist. Profiles show the highest and lowest available percentile measures as observed differences, not tactical claims. The three-player comparison shows raw and percentile rows, percentile-point differences and a radar for complete profiles. Radar series have distinct colors and line patterns. Similarity exposes only frozen Salah distances, with feature contributions and an unavailable state for other references. Data Lab offers preset and custom XY, numerical ticks with metric names and units, a linked player inspector, an accessible observation list, missing-axis counts, and the fixed-reference Y median and histogram. Overview shares the scatter encoding. Similarity displays its shared competition, minutes and search filters with a reset action. An empty result explains whether filters matched no profiles or matched profiles with no published distance.

**Recruitment.** The shared profile supports saving and returning to Discovery. Brief state is separate from Explorer scope. A saved shortlist shows selected player evidence, notes, video questions and unavailable valuation. Filters, metric choices, highlighted players, comparison selection, recent players and notes stay in the browser session. The prototype supports one editable brief and one shortlist. A production report should pin the brief, evidence version and selected candidates.

## Visual system

Football-native Analytics centers professional scouting evidence. Lead with player name, historical club, competition, season and supported position. Use compact player identity cards with original initials or neutral placeholders while asset rights are unresolved. Use portraits or crests only after verifying usage rights, and position or pitch visuals only where the underlying data supports them. Statistical profiles, percentile charts, interactive scatter plots and player comparisons carry the analytical hierarchy. The product scope excludes scores, news and fixtures.


| Token | Light value | Application |
| --- | --- | --- |
| Primary / hover / subtle | `#2563EB` / `#1D4ED8` / `#EFF6FF` | Primary actions, link/selection emphasis and selected backgrounds |
| Background / surface | `#F3F4F6` / `#FFFFFF` | Page and evidence surfaces |
| Text / secondary / muted | `#111827` / `#475569` / `#64748B` | Core facts, supporting text and subdued metadata |
| Border | `#E2E8F0` | Surface and table separation |
| Success / warning / error | `#15803D` / `#B45309` / `#DC2626` | Meaningful status signals |
| Comparison series | `#2563EB` / `#7E22CE` / `#9A3412` | Solid, dashed and dotted outlines respectively |

Horizontal primary navigation gives Analytics, Recruitment and Resources equal access. Compact secondary navigation keeps related views nearby and can scroll within its own region on mobile. The prototype uses original QuickScout geometry and assets. FotMob informed readable navigation and hierarchy. Gradient Sports informed linked comparison and exploratory charts. [FotMob](https://www.fotmob.com/) · [Gradient Sports](https://www.gradientsports.com/) · [Gradient FC Data Lab](https://fc.gradientsports.com/lab)

Representative light contrast ratios on white are 17.74:1 for core text, 7.58:1 for secondary text, 4.76:1 for muted text, and 6.70:1 for links. White on cobalt is 5.17:1. These checks cover selected token pairs, not full accessibility conformance. Tables provide raw alternatives to charts, focus is visible, and the browser inspection exercised skip-link activation and destination heading focus.

## Screenshots

| Surface | Desktop | Mobile |
| --- | --- | --- |
| Overview | [Desktop](evidence/v5-recruitment-ux/cobalt/desktop-overview.png) | [Mobile](evidence/v5-recruitment-ux/cobalt/mobile-overview.png) |
| Explorer | [Desktop](evidence/v5-recruitment-ux/cobalt/desktop-explorer.png) | [Mobile](evidence/v5-recruitment-ux/cobalt/mobile-explorer.png) |
| Player profile | [Desktop](evidence/v5-recruitment-ux/cobalt/desktop-profile.png) | [Mobile](evidence/v5-recruitment-ux/cobalt/mobile-profile.png) |
| Comparison | [Desktop](evidence/v5-recruitment-ux/cobalt/desktop-comparison.png) | [Mobile](evidence/v5-recruitment-ux/cobalt/mobile-comparison.png) |
| Similarity | [Desktop](evidence/v5-recruitment-ux/cobalt/desktop-similarity.png) | [Mobile](evidence/v5-recruitment-ux/cobalt/mobile-similarity.png) |
| Data Lab | [Desktop](evidence/v5-recruitment-ux/cobalt/desktop-lab.png) | [Mobile](evidence/v5-recruitment-ux/cobalt/mobile-lab.png) |
| Brief | [Desktop](evidence/v5-recruitment-ux/cobalt/desktop-brief.png) | [Mobile](evidence/v5-recruitment-ux/cobalt/mobile-brief.png) |
| Candidate discovery | [Desktop](evidence/v5-recruitment-ux/cobalt/desktop-candidates.png) | [Mobile](evidence/v5-recruitment-ux/cobalt/mobile-candidates.png) |
| Distance explanation | [Desktop](evidence/v5-recruitment-ux/cobalt/desktop-similarity-explanation.png) | [Mobile](evidence/v5-recruitment-ux/cobalt/mobile-similarity-explanation.png) |
| Shortlist report | [Desktop](evidence/v5-recruitment-ux/cobalt/desktop-shortlist.png) | [Mobile](evidence/v5-recruitment-ux/cobalt/mobile-shortlist.png) |
| Coverage | [Desktop](evidence/v5-recruitment-ux/cobalt/desktop-coverage.png) | [Mobile](evidence/v5-recruitment-ux/cobalt/mobile-coverage.png) |
| Research cases | [Desktop](evidence/v5-recruitment-ux/cobalt/desktop-research-cases.png) | [Mobile](evidence/v5-recruitment-ux/cobalt/mobile-research-cases.png) |

[Optional dark Overview](evidence/v5-recruitment-ux/cobalt/dark-desktop-overview.png)

### Final review screenshots

| Corrected surface | Desktop | Mobile |
| --- | --- | --- |
| Overview scatter | [Overview](evidence/v5-recruitment-ux/final-review/desktop-overview.png) | [Chart detail](evidence/v5-recruitment-ux/final-review/mobile-overview.png) |
| Data Lab scatter | [Data Lab](evidence/v5-recruitment-ux/final-review/desktop-lab.png) | [Chart detail](evidence/v5-recruitment-ux/final-review/mobile-lab.png) |
| Populated Salah similarity | [France candidates](evidence/v5-recruitment-ux/final-review/desktop-similarity.png) | [France candidates](evidence/v5-recruitment-ux/final-review/mobile-similarity.png) |
| Similarity empty state | [Sterling search](evidence/v5-recruitment-ux/final-review/desktop-similarity-empty.png) | [Sterling search](evidence/v5-recruitment-ux/final-review/mobile-similarity-empty.png) |

The screenshots above are separate from the earlier [cobalt baseline](evidence/v5-recruitment-ux/cobalt/) and [dark/light concepts](evidence/v5-recruitment-ux/).

## Internal evaluation

| Journey | Success criteria | Observation in Chromium |
| --- | --- | --- |
| A · Independent analytics | Start at Overview, pick a metric leader, open their profile, compare another player, change XY metrics and save without a brief. | Passed at 1440 × 1000 and 390 × 844 in light and on desktop in dark. The selected key-pass leader matched the raw release. Wide-forward comparison retained both selected players after back/forward. The plot retained custom axes and player focus on return. Saving from analytics showed an independent shortlist. |
| B · Recruitment | Start at Overview, create Salah replacement brief, filter historical France affiliations to at least 1,500 minutes, inspect profile and distance features, save two and retain a video question on reload. | Passed at both light viewports. The list returned 36 candidates against the fixed 152-player reference. M. Depay and K. Mbappé remained saved after reload with the video question. Switching to role-first removed Salah distance. |

Final review coverage adds five ordered numerical ticks per axis with no overlapping labels at the tested sizes. A Sterling-only search correctly has zero comparable candidates. Reset restores all 150 published candidate distances. France and minimum exposure filters recover a populated list while retaining the 151-profile fit and the same displayed Depay distance. The scripted inspection tested browser navigation, skip link focus, session state, missing NPG, unsupported similarity, data requests, and lack of page-level horizontal overflow on inspected routes. Local screenshot inspection checked chart labels, evidence hierarchy and mobile column behavior. Horizontal table scroll is still required for full details on small screens. Keyboard selection has a text observation list. Real touch ergonomics, screen-reader behavior, task time, independent interpretation and recruitment outcomes require separate user testing. [Reproducible browser checks](../../research/recruitment-ux/evaluate.cjs)

## Data boundaries and Phase 8.3 sequence

The browser reads only the attributed 152-player public Wyscout release. It does not open the 2,571-profile research database. Reference populations stay fixed. Percentiles show only supported historical measures with at least 75 observations and 95% coverage, with 151 or 152 observations per field. Observed zero remains numeric and missing remains unavailable. Club filters select historical affiliations, while observed measures pool season activity across stints. The broad publisher role and wide-forward reference do not validate a tactical role. Similarity is statistical style distance. No modern data, financial estimates or confidence grades are presented. [Phase 8.2A validation](../data/V5_STATISTICAL_FOUNDATION.md)

1. After approval, build the navigation and Overview shell using the existing app's historical release loader, shared workspace shell and public scope labels.
2. Reuse Explorer cohort filters, profile measurements, percentiles and comparison views. Move shared analytical selection and route state into an explicit, versioned contract. Keep the scoring and publication boundaries.
3. Extend existing Data Lab presets, XY, scatter and distributions with keyboard point selection and fixed-reference labels. Wire profile/compare navigation before integrating brief and shortlist state.
4. Validate both journeys independently with scouts and accessibility participants. Keep arbitrary-reference publication and valuation gated on their own evidence and rights decisions.

[Scoped Phase 8.3 production implementation plan](V5_PHASE_8_3_PLAN.md).

### CI investigation

PR #16 remained open, draft and mergeable against main. GitHub reports the CI workflow as active, with normal pull-request events and pushes to main as triggers. When the revised heads first appeared in the PR, the Actions check suite and run were absent. Actions later registered and passed the runs for both earlier revision heads without a workflow change. The delay is observable in the run creation timestamps. GitHub did not expose a more specific cause. Use only the Actions run attached to the final reviewed head for the merge gate. [Earlier revision run](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/47238966016) · [Previously pending head run](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/47239472922)
