# Phase 8.3D.1 cross-route acceptance

Phase 8.3C closed with [PR #21](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/pull/21) at `790953ebffcda923effa1e1caedde8901da93413`. The merge tree matched the approved head and [post-merge CI](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/47859548811) passed. The live deployment remained `dpl_7VawDj9q8pjZXMVAhe7qKG13G97e`.

## State ownership

| Surface | Cross-route state | Route-local state |
| --- | --- | --- |
| Overview | Candidate filters, selected analytics player, metric and axes. Recognized URL parameters take precedence over restoration of the bare route from session storage. | Chart focus and temporary disclosure. |
| Explorer and Profile | Candidate filters and analytics player, Explorer preset, columns, display and sort, and Profile section. Player links set the destination player explicitly. | Search input editing, filter expansion and keyboard focus. |
| Data Lab | X and Y metrics, analytical purpose, view, distribution metric, selection and filters. | Histogram bin disclosure and point focus. |
| Similarity Discovery | Reference, candidate, and candidate filters. Changing reference clears the inspected candidate. Filtering can hide a candidate while preserving inspection state. | Reference search text and disclosure panels. |
| Comparison | Saved player list and baseline. Focused mode derives the visible pair from the similarity IDs and leaves the saved parameters intact. Restore drops the focus flag. | Focus flag applies only on Comparison. Radar visibility is local. |
| Historical Salah study and methods | Candidate filters and compatible analytics state are carried in the URL. The analytics player is stored as `analyticsPlayer` on the legacy route. | Existing `player`, `compare`, `search`, sorting and tab parameters still operate on the frozen study. |
| Recruitment | The shell and the scouting dashboard, recommender, historical study and synthetic workspace handoffs carry the compatible analytics URL parameters. | Provider target, results, and synthetic inputs are local to their workflows. |

## Acceptance coverage

- **A · Discovery** — Overview with candidate filters → Explorer with scoring preset and raw values → Profile → Comparison → Explorer. The round trip retains filters, preset, and display at desktop and mobile widths.
- **B · Data Lab** — Explorer → Lab preset → custom axes → keyboard inspection → Distribution → Profile → Comparison → Lab. Verifies selected player, axes, view, filters, and reload. Existing Lab tests verify fixed reference geometry, medians, bins, and missing observations.
- **C · Similarity** — Arbitrary reference → candidate evidence → zero-match filter → restore candidate → focused Comparison → restore saved players and baseline → return to inspected candidate. Existing Similarity tests exercise empty and full saved lists, Back, Forward, reload, and additive comparison.
- **D · Historical research** — Resources → published Salah study → local player and search changes → Similarity. Desktop and mobile tests keep the shared selection separate from study parameters. Legacy study tests cover the frozen rankings, methods, and existing deep links.
- **E · Missing evidence** — Invalid direct link → Sterling profile → explicit non-penalty-goals omission → unranked disclosure → Comparison retains the observed values. The historical reason and published per-metric reference denominators remain available.
- **Recruitment handoff** — Analytics → Scouting Dashboard → Recommender → historical study → Comparison. Saved comparison parameters survive. The provider target field and legacy study search start independently.

The first quality PR awaits independent integration review. Phase 8.3D.2 covers mobile evidence and chart accessibility. Phase 8.3D.3 covers performance baselines and release readiness. Production release has its own approval gate.
