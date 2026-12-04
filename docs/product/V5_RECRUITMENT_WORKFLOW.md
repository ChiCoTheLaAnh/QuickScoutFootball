# QuickScout V5 recruitment workflow

**Product mission.** From recruitment brief to evidence-backed shortlist.

**Analyst and decision.** A football recruitment analyst has a positional need and wants to decide which eligible players merit targeted video review. The deliverable is a shortlist with a rationale, evidence gaps and questions for the next scout. Transaction value, recommendation grades and confidence probabilities are outside this decision.

## Prototype and evidence

Run from repository root with the existing Node dependencies and Python 3.9+. The prototype reads the public Wyscout release directly. The local server is bound to loopback.

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

- [Dark concept](http://127.0.0.1:8765/research/recruitment-ux/?theme=dark#brief)
- [Light concept](http://127.0.0.1:8765/research/recruitment-ux/?theme=light#brief)

With the server running and Playwright Chromium available, run `node research/recruitment-ux/evaluate.cjs` to reproduce the task inspection and screenshots. The theme control switches palettes while keeping the current session and route. The source is confined to [the research prototype](../../research/recruitment-ux/). The app retains its existing routes, including the separate Salah study at `/dashboard/recruitment`, Explorer at `/dashboard/recruitment/explorer`, Data Lab at `/dashboard/recruitment/lab`, and synthetic workspace at `/dashboard/recruitment/v3`.

| Concept | Desktop | Mobile |
| --- | --- | --- |
| Dark | [Discovery](evidence/v5-recruitment-ux/dark-desktop-discovery.png) · [Comparison](evidence/v5-recruitment-ux/dark-desktop-comparison.png) · [Data Lab](evidence/v5-recruitment-ux/dark-desktop-lab.png) · [Shortlist](evidence/v5-recruitment-ux/dark-desktop-shortlist.png) | [Discovery](evidence/v5-recruitment-ux/dark-mobile-discovery.png) · [Shortlist](evidence/v5-recruitment-ux/dark-mobile-shortlist.png) |
| Light | [Discovery](evidence/v5-recruitment-ux/light-desktop-discovery.png) · [Comparison](evidence/v5-recruitment-ux/light-desktop-comparison.png) · [Data Lab](evidence/v5-recruitment-ux/light-desktop-lab.png) · [Shortlist](evidence/v5-recruitment-ux/light-desktop-shortlist.png) | [Discovery](evidence/v5-recruitment-ux/light-mobile-discovery.png) · [Shortlist](evidence/v5-recruitment-ux/light-mobile-shortlist.png) |

## Workflow specification

| Surface | Analyst action and hierarchy | Decision evidence and fallback |
| --- | --- | --- |
| Brief | Choose replacement or role-first. Name the brief and set exposure and historical league filters. Show dataset and reference population before the first action. | Replacement mode offers the frozen Salah reference. Role-first begins without a player target. The historical prototype offers one wide-forward cohort. |
| Discover | Review candidate count, pinned reference size, filters and evidence table. Open a player or save for review. Search by player or historical club. | Eligibility filters control candidates only. A clear no-results state returns the analyst to the filters. Default replacement sort is Salah distance. Role-first sorts by observed performance and removes distance from the table. |
| Profile | Read historical club, minutes, observed values, eligible percentiles and field-specific denominators. | A supported field with missing player evidence displays “Unavailable.” Text and values carry the meaning of the percentile bars. A video question helps translate observations into the next task. |
| Compare | In replacement mode, open the two-player comparison and inspect raw values alongside feature shares of squared distance. | A difference comes from observed statistical activity, with no implication of superior quality. Incomplete comparisons retain available raw values and show the distance gap. Arbitrary-reference publication is outside the frozen release. |
| Guided Data Lab | Choose shooting/scoring or creation/progression, inspect the fixed reference plot, and open a point from the linked observations list. | The axis ranges and omission count are visible. The reference marker uses shape plus color, and the observation list provides an equivalent keyboard-accessible route. |
| Shortlist & report | Review selected players, metrics, limitations and video questions. Add notes and reopen a profile. | The session holds one editable brief, shortlist and notes. A future production report should pin the brief, measurement versions, selected candidate evidence and user notes. Sharing or export would require its own product and rights review. |
| Coverage & methodology | Open from the rail, discovery, profile or footer. Read eligibility before expanding definitions and source credits. | Show source period, scope, attribution and missingness. Preserve the separate historical research case. |

**Navigation.** Brief → Discover → Player profile → Comparison or Shortlist. Data Lab is available from primary navigation and Discovery. Its point list returns to profiles. Shortlist links return to evidence, and coverage is available throughout the journey. A URL hash supports browser back and forward. Focus moves to the destination heading; native controls and the skip link support keyboard entry.

**Evidence policy.** The 152-player public 2017/18 cohort stays fixed when league, club search or minutes change. Percentiles require at least 75 observations and 95% coverage in this studied reference, with denominators shown as 151 or 152 of 152. The published similarity fit used 151 complete profiles. Historical clubs are affiliations, while metrics pool season activity across observed stints. Publisher Forward and the wide-forward origin rule describe observed groups. Tactical interpretation and recruitment effectiveness still require validation. Unknown evidence and valuation remain unavailable. The prototype never reads the broader research-only database. [Statistical validation and limitations](../data/V5_STATISTICAL_FOUNDATION.md)

## Internal evaluation

**Shared task.** Using the 2017/18 public release, create a Salah replacement brief for players associated with French clubs and at least 1,500 minutes. Open M. Depay, review his denominators and comparison differences, then save him. Use the creation/progression Data Lab to inspect and save K. Mbappé. Record a video note, reload, confirm both players and the note, then inspect data policy. As a separate check, switch to role-first and confirm the candidate and individual views omit Salah comparison controls.

**Completion criteria.** Reach the evidence and shortlist from the brief, recover the result by returning through navigation, preserve 152 reference profiles when changing filters, retain two shortlist entries and the note after reload, and clearly disclose the lack of valuation and the historical scope.

| Criterion | Dark, desktop / mobile | Light, desktop / mobile |
| --- | --- | --- |
| Shared task | Pass / pass · 36 candidates, two saved | Pass / pass · same results |
| Unchanged reference and role-first behavior | Pass / pass · filters changed candidate counts and role-first omitted similarity controls | Pass / pass · same contract |
| Navigation and persistence | Pass / pass · skip link, route focus, Lab links and notes reload | Pass / pass · same controls |
| Layout | Pass / pass · no page-level overflow at 1440 × 1000 and 390 × 844 | Pass / pass · same geometry |

The first mobile inspection placed the results below the fold. The final design collapses filters on small screens and exposes the first candidate in the initial viewport. Wide tables remain in labeled, focusable horizontal scroll regions. Analysts can enter comparison and save from the profile without using the rightmost table columns.

**Accessibility inspection.** Both themes use underlined evidence links, visible focus, semantically labeled controls and data tables, labeled scroll regions, and a textual plot alternative. Sampled contrast ratios for dark/light were 14.46/14.93 for primary text on the panel, 6.15/5.51 for panel-hero secondary text, and 10.69/6.81 for links on panels. This inspection used Chromium at two viewport sizes plus spot checks of the rendered screenshots. Screen-reader behavior, forced colors, user preference, task time and decision quality await independent testing.

**Recommendation.** Take the dark concept forward as the default in the next design review. In this inspection its links and focus accents differentiated actions more strongly across dense surfaces, and the reference marker was more distinct against the plot. The light palette has slightly higher primary text contrast and is an alternative to test for bright rooms and report reading. Both prototypes completed the task with identical information and navigation. This is an internal design recommendation, with no independent user evidence favoring either palette.

The design draws on the emphasis on comparison and exploratory evidence in professional sports analytics. The QuickScout palette, layout, components and wordmark are original to this prototype. [Gradient Sports](https://www.gradientsports.com/) · [Gradient FC Data Lab](https://fc.gradientsports.com/lab)
