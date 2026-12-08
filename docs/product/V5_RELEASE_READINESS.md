# V5 Phase 8.3D.3 release readiness

Historical Analytics includes Overview, Explorer, Profile, Comparison, Data Lab, Similarity Discovery and the archived Salah study. PR #23 delivered and passed independent review for responsive evidence, chart alternatives, and keyboard and emulated touch interaction. It merged at `601626eebc9abcb5133a8bbf4b47a457fd1373c0`. The production alias was verified on `dpl_7VawDj9q8pjZXMVAhe7qKG13G97e` at `2cb40a8c9fcf57217276da506d29d15cb9a1c999` after that merge. The Phase 8.3D.3 changes are for integration review. [PR #23](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/pull/23) · [Responsive evidence](V5_RESPONSIVE_ACCESSIBILITY.md)

## Performance baseline

Use Node 22, the locked npm tree, and a seed-only environment. From the recorded commit run:

```sh
npm ci
npm run build
npm run start -- --hostname 127.0.0.1 --port 3193
# In a second terminal
node scripts/benchmark-analytics.mjs
```

The benchmark uses Chromium with one active sample, a warmed local server, and fresh browser contexts. It records 30 samples per scenario and profile and discards three warm-action warmups. The desktop viewport is 1440 × 900. The mobile profile is 390 × 844, with touch emulation, 4× CPU slowdown, 1.6 Mbps down, 750 Kbps up, and 150 ms added latency. Warm actions use the cache and prefetches from the same sample's source page. Keep the viewport, host load, browser, fixtures and instrumentation fixed for comparisons. The report records desktop and mobile distributions, failed samples and deduplicated JavaScript transfer and decoded sizes. Traces, long tasks, and Event Timing entries live in ignored `.tmp/analytics-performance/`. Archive that directory before another baseline or comparison run. For an interrupted run, set `QS_PERF_RESUME=1` on the same commit, machine and browser to repeat incomplete or failed scenarios.

Cold elapsed time starts at browser navigation and ends when the route-specific content is visible and a double animation frame completes. It is a rendered-content proxy for readiness. Warm elapsed time includes Playwright action dispatch and assertion time and ends after the resulting UI has painted. Use trace events to diagnose budget misses. JS transfer counts resources completed by the sample's observation cutoff and can include prefetched scripts. Cached resources can have zero transfer size. These are local lab measurements.

| Scenario | Desktop p95 ceiling | Mobile p95 ceiling |
| --- | ---: | ---: |
| Initial route LCP | 2500 ms | 3500 ms |
| Initial route rendered content | 3000 ms | 4500 ms |
| Navigation or Similarity reference change | 500 ms | 800 ms |
| Filter, scatter inspection, observation table expand or sort | 200 ms | 300 ms |

Require zero unexpected failed application requests, console errors, hydration errors, or uncaught exceptions. Cap per-route JS transfer growth at the smaller of 5% and 25 KiB. Keep a performance change only if the affected p95 improves by at least 15% and by more than run-to-run variation, with no repeatable regression over 10% elsewhere. Keep findings and measured fixes in separate reviews.

### Recorded baseline

Commit `601626eebc9abcb5133a8bbf4b47a457fd1373c0` on Apple M4, Darwin 25.5.0, Node v22.23.5 and Chromium 148.0.7778.96. Timing cells are median / p95 / interquartile range in milliseconds. Transfer sizes are p95 KiB.

| Initial route | Desktop rendered | Desktop LCP | Mobile rendered | Mobile LCP | JS transfer desktop / mobile |
| --- | ---: | ---: | ---: | ---: | ---: |
| Overview | 88 / 121 / 15 | 88 / 124 / 16 | 554 / 558 / 6 | 552 / 568 / 12 | 167 / 139 |
| Explorer | 216 / 478 / 120 | 124 / 460 / 184 | 2288 / 2302 / 10 | 1732 / 1744 / 8 | 228 / 140 |
| Profile | 87 / 356 / 15 | 68 / 344 / 12 | 2036 / 2051 / 2 | 1568 / 1584 / 0 | 231 / 139 |
| Comparison | 109 / 392 / 15 | 84 / 368 / 16 | 2052 / 2068 / 3 | 1596 / 1608 / 8 | 231 / 139 |
| Lab | 154 / 397 / 286 | 132 / 384 / 292 | 2086 / 2119 / 14 | 1664 / 1728 / 24 | 228 / 142 |
| Similarity | 129 / 181 / 16 | 104 / 168 / 28 | 2036 / 2054 / 2 | 1964 / 1976 / 8 | 231 / 209 |

| Action | Desktop | Mobile |
| --- | ---: | ---: |
| Overview → Explorer | 951 / 1016 / 25 | 1032 / 1088 / 20 |
| Change Similarity reference | 85 / 88 / 5 | 249 / 295 / 10 |
| Filter to empty results | 71 / 102 / 25 | 84 / 112 / 24 |
| Inspect scatter point | 80 / 85 / 5 | 146 / 219 / 32 |
| Expand 152 observations | 150 / 169 / 18 | 223 / 478 / 24 |
| Sort 152 Explorer rows | 154 / 199 / 29 | 528 / 592 / 15 |

The final run recorded 722 measured attempts and 11 failed or diagnostically flagged samples. The first pass stopped early on the throttled mobile observation table and Explorer sort. Both scenarios were repeated with a longer setup timeout and idle sleep prevented. Sort collected a clean 30-sample series. The table series still saw Chromium network changes and setup timeouts, so its timings are provisional and require a clean repeat.

Warm navigation exceeded both Playwright wall-clock budgets. A separate five-trial browser check timed the click to the destination heading and paint at 370–385 ms on desktop and 505–527 ms on mobile. That indicates substantial test-driver polling overhead. Use a full series of browser-timed trials before treating navigation as an app bottleneck. Mobile Explorer sorting reached 592 ms p95 against the 300 ms ceiling in a clean wall-clock run. Five separate browser-timed change-to-paint trials were 158–206 ms. Repeat both interactions with full browser-timed series before deciding whether to change the app.

## Regression gates

- Run lint, production build, Vitest, seed-only smoke and full Playwright with `BASE_URL` set to the running production-mode server. Existing browser suites cover deep links, invalid and empty search, Back and Forward, 320–1440 px reflow, keyboard inspection, responsive evidence and independent Recruitment state. The cross-route suite also verifies five-player comparison restoration on reload and the incomplete Sterling profile in Data Lab.
- Run the [checksum-backed public similarity protocol](../data/V5_PUBLIC_SIMILARITY_VALIDATION.md) against the checksum-pinned private inputs. Require zero parity failures and rank changes across 22,650 directed comparisons, 158,550 contributions and 906 filter checks. Verify frozen Salah and synthetic V3 SHA-256 values. Keep the 2,571-profile research corpus and raw traces outside public routes, Git and Vercel.
- Require exact-head CI and independent review for each integration. Record the merged SHA separately from the release candidate and live SHA.

Local Node 22 lint, production build and seed-only smoke passed. Vitest passed 180 tests with three skips. The offline parity protocol independently verified both frozen hashes and reported zero parity failures or rank changes.

## Owner manual checklist and known limitations

Record commit, device, OS, browser, assistive technology version, expected and actual result, and severity. Mark tests as pass, fail, pending, or unavailable. Use only consented, anonymized scout notes.

| Check | Steps and acceptance | Status |
| --- | --- | --- |
| VoiceOver and Safari | Reach all product areas, choose a Similarity reference, read names and contribution units, navigate table headers, use the chart alternative, and return focus from the Lab inspector. | Pending |
| NVDA and Chrome or Firefox | Repeat the VoiceOver journey with speech and keyboard. Check status announcements, table headers and focus return after closing evidence. | Availability unverified |
| Physical touch | On an actual phone, tap near isolated, overlapping and edge points. Choose and cancel. Scroll over the chart and verify no accidental selection. Verify the observation-table alternative. | Pending |
| Scaling and reflow | Use 200% text sizing and 400% zoom from a 1280 CSS-pixel viewport. Verify visible focus, full values, usable localized table scrolling, and reachable controls. | Pending |
| Independent scout | Ask the participant to pick a reference, explain a rank and contribution, identify unavailable evidence, compare the pair and restore the saved comparison. Record unaided completion and interpretation errors. | Pending |

Post-merge CI on `601626e` failed in the filtered Overview-to-Lab journey. React reported a hydration mismatch in the navigation's `aria-current` attribute. Rerunning the failed job on the same SHA passed. A separate local production-mode run passed 49 of 50 browser tests and timed out on the Lab inspector's Add to Comparison after returning from Profile. Track these as separate findings until reproduction establishes a shared cause. A two-worker rerun against the production build passed all 50 cases, including the same Lab test. Keep the original failures open for investigation before release. [Post-merge CI](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/47935011713)

Chromium and axe cover representative states. They do not establish WCAG conformance. Dense tables require local horizontal scrolling on narrow screens. The 2017/18 reference has 152 published profiles, of which 151 fit the complete-case distance. The study supports statistical proximity within that cohort. Recruitment effectiveness remains unestablished and weight sensitivity reached 60% top-five overlap in the worst case.

An unusable required journey, inaccessible evidence without an equivalent, persistent budget misses, parity or attribution failure, and unverified safeguards block release readiness. Escalate unavailable manual evidence to the owner before a release decision.

## Manual release and rollback

1. Record the separately authorized release SHA from reviewed, merged and green `main`, the prior healthy deployment ID, and the associated test evidence. No release SHA has been authorized for this milestone.
2. Verify the exact clean checkout, project and team, linked repository root, effective Node version, production branch, production environment variable names and scopes, branch restrictions and saved Ignored Build Step. Record the active production alias and ensure the rollback target is Ready. Use the [repository release policy](../../README.md#manual-production-release-policy).
3. Under explicit release authorization, run `vercel deploy --prod --skip-domain` from the reviewed checkout to create a production-targeted build without assigning production domains, then confirm its commit and run smoke on the deployment URL. Verify all six Analytics routes, Similarity evidence and rank, Historical Salah attribution and licenses, frozen hashes from the approved source, and the existing recommendation flow. Run `vercel promote <verified-deployment-url>` only after those checks pass. [Vercel CLI deploy options](https://vercel.com/docs/cli/deploy)
4. Verify public alias and SHA, rerun smoke and monitor 5xx and browser errors at promotion and after 30 minutes. If critical smoke fails, the alias or commit differs, attribution or evidence is missing, or a new defect prevents a required journey, run `vercel rollback <prior-production-deployment-url>` to restore the recorded deployment. Confirm the restored alias and rerun smoke.
