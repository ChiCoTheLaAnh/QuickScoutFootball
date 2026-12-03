# QuickScout V5 baseline recovery

Audit date December 3, 2026. GitHub `main` resolved to [`9fbb02f3a5619f27e2030f861b5879c4b3989401`](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/commit/9fbb02f3a5619f27e2030f861b5879c4b3989401) and matched the fetched ref. The managed worktree `v5-foundation-recovery` started clean at that revision and uses `codex/v5-foundation-recovery`. This checkout is the source of the audit and screenshots.

## Preservation

| Location | Finding and treatment |
| --- | --- |
| Original local `main` | `17b310fb5342db72bb8bc8b035683b99e1f6954e`. Four local commits and seven remote commits appear on opposite sides after the fetch. The local commits include an offline Transfermarkt audit, an offline Salah benchmark, a merge, and a local V3 implementation. Existing work stayed on its original branch. |
| Original working tree | Modified generated Next.js typing file, untracked Wyscout research and profiling outputs, Salah reviewer guide and evaluation scripts, desktop metadata and an existing autostash. The filename and checksum manifest was compared before and after the audit. |
| Wyscout integration | `77a8e7584e74e5c2542388b2c3653c19b7d9b5b3` is an ancestor of the pinned remote commit via PR #12. The nested local integration checkout retains its existing generated-file change. |
| Synthetic V3 | Remote release is present. Original local payload bytes differ and remain on local main. The audit preserves both by leaving the two histories intact. |
| Restricted local inputs | Developer environment configuration and offline raw provider/Transfermarkt inputs remain in ignored locations. The only copied test input was the CC BY-derived Wyscout season CSV in the worktree's ignored test cache. |

The frozen Wyscout release SHA-256 is `08859017c024dd07261808506f801d704e63810b6d92bc7ba677cde5ea30a254`. The remote synthetic V3 JSON SHA-256 is `d0a279644b5a7026a693360ae9507b41b49d0a18f5a2db42af168f8ebc610d46`. A targeted scan of the baseline's tracked filenames and selected credential formats found the environment template and a raw-directory placeholder, with no matching credential patterns. This was a scoped scan of the audit baseline. [Historical source manifest](../../research/wyscout2017/sources.json)

## Reusable implementation

- [Public release adapter](../../src/lib/recruitment/wyscout.ts) hashes the artifact before validation and retains provenance. The historical Python pipeline aggregates attributable events, verifies exposure and retains provider metric definitions. The broader derived CSV had 2,571 rows and 2,571 unique IDs. [Pipeline](../../research/wyscout2017/README.md)
- The published workspace offers five fixed ranking methods, percentiles, radar and contribution views. Explorer uses historical club/league stints while retaining pooled season totals. Comparison supports any two released profiles, with published distance terms reserved for the Salah comparison. [Baseline dashboard contract](../analytics/WYSCOUT_DASHBOARD.md)
- Data Lab reuses cohort filters and offers raw XY and fixed-boundary distributions. It preserves missingness and shows contributing and omitted counts. The V5 gaps are guided presets and validated new populations. [Lab analytics](../../app/dashboard/recruitment/lab/analytics.ts)
- Existing player search, recommendation, history and export behavior are reusable. The app supports seed-only operation. Existing provider sync, durable run claims, quota gates, dbt, and CI provide a starting point for controlled ingestion and regression testing. [Setup and verification](../../README.md)

## Fresh verification

Node 22.23.5 with the locked dependencies. Local production server on loopback, seed mode, Chromium with two Playwright workers. No provider or hosted database credentials were used.

| Check | Result |
| --- | --- |
| ESLint, Next.js production build and TypeScript | Passed. The build printed an advisory about an older baseline-browser-mapping package. |
| Vitest | 165 passed, two hosted checks skipped. |
| Historical Python | Six event-pipeline, four profiling and four release tests passed. The first profiling attempt needed the ignored Wyscout CSV. The rerun used the copied licensed cache. No raw reingestion was performed. |
| Playwright | 15 passed in 10.5 seconds, including historical comparisons, Explorer and Lab, the seed recommendation flow, mobile focus restoration and V3. |

## Desktop and mobile evidence

Default views at 1440 × 1000 and 390 × 844. All six routes returned HTTP 200 and had no page-level horizontal overflow at either width. Individual tables can scroll. Timing is the median of five local loopback loads per viewport using `DOMContentLoaded` end. It describes this machine and local server, with no production or interaction latency inference.

| Surface | Desktop | Mobile | Median desktop / mobile |
| --- | --- | --- | --- |
| Recommender | [Desktop](evidence/v5-baseline/home-desktop.png) | [Mobile](evidence/v5-baseline/home-mobile.png) | 6 / 7 ms |
| Dashboard | [Desktop](evidence/v5-baseline/dashboard-desktop.png) | [Mobile](evidence/v5-baseline/dashboard-mobile.png) | 10 / 6 ms |
| Salah study | [Desktop](evidence/v5-baseline/study-desktop.png) | [Mobile](evidence/v5-baseline/study-mobile.png) | 40 / 35 ms |
| Explorer | [Desktop](evidence/v5-baseline/explorer-desktop.png) | [Mobile](evidence/v5-baseline/explorer-mobile.png) | 8 / 19 ms |
| Data Lab | [Desktop](evidence/v5-baseline/lab-desktop.png) | [Mobile](evidence/v5-baseline/lab-mobile.png) | 10 / 9 ms |
| Synthetic V3 | [Desktop](evidence/v5-baseline/synthetic-v3-desktop.png) | [Mobile](evidence/v5-baseline/synthetic-v3-mobile.png) | 11 / 15 ms |

The [master plan](QUICKSCOUT_V5_MASTER_PLAN.md#ux-and-information-architecture) records severity and acceptance criteria. Manual accessibility certification and production performance remain outside this local audit.
