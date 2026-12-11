# V5 Phase 8.3D.3 release readiness

Historical Analytics includes Overview, Explorer, Profile, Comparison, Data Lab, Similarity Discovery and the archived Salah study. PR #23 delivered and passed independent review for responsive evidence, chart alternatives, and keyboard and emulated touch interaction. It merged at `601626eebc9abcb5133a8bbf4b47a457fd1373c0`. The production alias was verified on `dpl_7VawDj9q8pjZXMVAhe7qKG13G97e` at `2cb40a8c9fcf57217276da506d29d15cb9a1c999` after that merge. The Phase 8.3D.3 changes are for integration review. [PR #23](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/pull/23) · [Responsive evidence](V5_RESPONSIVE_ACCESSIBILITY.md)

## Verified integration baseline

On December 8, 2026, [draft PR #24](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/pull/24) was clean and mergeable at `cd979ac15ae6666dea449cb14bf3071140dba5fc` against live `main` at `601626eebc9abcb5133a8bbf4b47a457fd1373c0`. Application and dbt CI passed for that starting head. `vercel.json` disables Git builds for `main`, this branch and the previously listed branches. The linked project's saved Ignored Build Step exits 0 in Production and 1 for Preview. The production target remained `dpl_7VawDj9q8pjZXMVAhe7qKG13G97e`. [Starting-head CI](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/47971607874)

## Performance verification

Use Node 22, the locked npm tree, and a seed-only environment. From the recorded commit run:

```sh
npm ci
npm run build
npm run start -- --hostname 127.0.0.1 --port 3193
# In a second terminal
node scripts/benchmark-analytics.mjs
```

The benchmark uses one active Chromium sample on a warmed seed-only server, fresh browser contexts and 30 measured trials per scenario and profile. Warm series include three separate warmups. The desktop viewport is 1440 × 900. Mobile uses the Pixel 7 touch profile at 390 × 844, with 4× CPU slowdown, 1.6 Mbps down, 750 Kbps up and 150 ms latency. Warm pages settle to network idle before preparation and the measured action. Chromium applies throttling per request and the runner verifies a matching rule was actually used. The original legacy CDP mode is available for diagnosis with `QS_PERF_NETWORK=legacy`. [Chromium network emulation protocol](https://chromedevtools.github.io/devtools-protocol/tot/Network/#method-emulateNetworkConditionsByRule)

Cold browser timing uses the navigation performance origin. Warm browser timing starts from the captured action event timestamp. Both stop at the second animation frame after the scenario-specific outcome is observable, using a browser-side observer. This measures rendered content or action completion. Playwright wall time separately includes driver dispatch and assertion polling. Cold LCP is reported independently. JS transfer is deduplicated at the sample cutoff and may include prefetch. These are local lab measurements.

Final reports, traces and append-only trial logs are under ignored `.tmp/analytics-browser-timing/`. Earlier wall-clock reports and traces remain under ignored `.tmp/analytics-performance/`. Archive the directories for comparisons. `QS_PERF_SCENARIO=mobile-table` selects a single series, and `QS_PERF_RESUME=1` reuses complete, clean series on the same commit and runtime. Replaced series and their failures remain in the report history and trial logs.

| Scenario | Desktop p95 ceiling | Mobile p95 ceiling |
| --- | ---: | ---: |
| Initial route LCP | 2500 ms | 3500 ms |
| Initial route rendered content | 3000 ms | 4500 ms |
| Navigation or Similarity reference change | 500 ms | 800 ms |
| Filter, scatter inspection, observation table expand or sort | 200 ms | 300 ms |

Require zero unexpected failed application requests, console errors, hydration errors, or uncaught exceptions. Cap per-route JS transfer growth at the smaller of 5% and 25 KiB. Keep a performance change only if the affected p95 improves by at least 15% and by more than run-to-run variation, with no repeatable regression over 10% elsewhere. Keep findings and measured fixes in separate reviews.

### Preserved initial wall-clock baseline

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

The final run recorded 722 measured attempts and 11 failed or diagnostically flagged samples. The first pass stopped early on the throttled mobile observation table and Explorer sort. Both scenarios were repeated with a longer setup timeout and idle sleep prevented. Sort collected a clean 30-sample series. The original mobile table attempt had two flagged records across 23 recorded rows, including `net::ERR_NETWORK_IO_SUSPENDED`. Its follow-up had 11 flagged records across 32 recorded rows, including failed warmups, `net::ERR_NETWORK_CHANGED` and setup timeouts. Mobile Sort had one initial setup timeout in nine recorded rows. These Chromium transport errors and timeouts occurred on the loopback test path. The evidence does not identify an application HTTP error or establish what changed in the host network.

Warm navigation exceeded both Playwright wall-clock budgets. A separate five-trial browser check timed the click to the destination heading and paint at 370–385 ms on desktop and 505–527 ms on mobile. That indicates substantial test-driver polling overhead. Use a full series of browser-timed trials before treating navigation as an app bottleneck. Mobile Explorer sorting reached 592 ms p95 against the 300 ms ceiling in a clean wall-clock run. Five separate browser-timed change-to-paint trials were 158–206 ms. Repeat both interactions with full browser-timed series before deciding whether to change the app.

### Browser-timed verification before the hydration fix

Measured app baseline `cd979ac15ae6666dea449cb14bf3071140dba5fc` on Apple M4, Darwin 25.5.0, Node v22.23.5 and Chromium 148.0.7778.96. Timing cells show median / p95 / minimum–maximum in milliseconds. Warm LCP describes the source page and is omitted from the action table. JS columns show transfer / decoded p95 KiB.

| Profile and route | Browser render | Browser LCP | Playwright | JS KiB | Valid / attempted | Failed | Verdict |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Desktop Overview | 39 / 42 / 34–73 | 68 / 72 / 64–116 | 65 / 70 / 63–129 | 231 / 821 | 30 / 30 | 0 | PASS |
| Desktop Explorer | 152 / 179 / 143–189 | 124 / 180 / 88–192 | 157 / 198 / 152–198 | 228 / 812 | 30 / 30 | 0 | PASS |
| Desktop Profile | 69 / 73 / 64–337 | 60 / 72 / 60–344 | 70 / 75 / 67–348 | 231 / 821 | 30 / 30 | 0 | PASS |
| Desktop Comparison | 70 / 73 / 64–356 | 68 / 76 / 64–364 | 77 / 87 / 73–364 | 231 / 821 | 30 / 30 | 0 | PASS |
| Desktop Data Lab | 73 / 90 / 70–108 | 72 / 92 / 68–100 | 81 / 96 / 77–147 | 228 / 812 | 30 / 30 | 0 | PASS |
| Desktop Similarity | 86 / 103 / 80–104 | 92 / 104 / 84–104 | 94 / 110 / 89–128 | 231 / 821 | 30 / 30 | 0 | PASS |
| Mobile Overview | 551 / 560 / 527–563 | 550 / 564 / 524–1556 | 552 / 561 / 529–570 | 139 / 460 | 30 / 30 | 0 | PASS |
| Mobile Explorer | 1730 / 1761 / 1722–1793 | 1728 / 1760 / 1720–1792 | 2291 / 2344 / 2273–2406 | 140 / 464 | 30 / 30 | 0 | PASS |
| Mobile Profile | 1568 / 1596 / 1554–1610 | 1568 / 1600 / 1556–1612 | 2035 / 2052 / 2020–2076 | 139 / 460 | 30 / 30 | 0 | PASS |
| Mobile Comparison | 1588 / 1604 / 1574–1626 | 1590 / 1608 / 1576–1628 | 2046 / 2061 / 2033–2080 | 139 / 462 | 30 / 30 | 0 | PASS |
| Mobile Data Lab | 1660 / 1682 / 1652–1695 | 1660 / 1684 / 1648–1700 | 2078 / 2094 / 2072–2166 | 142 / 470 | 30 / 30 | 0 | PASS |
| Mobile Similarity | 1961 / 1994 / 1955–1994 | 1960 / 1988 / 1956–1996 | 2032 / 2052 / 2027–2083 | 209 / 759 | 30 / 30 | 0 | PASS |

| Profile and action | Browser event to paint | Playwright | Valid / attempted | Failed trials / warmups | Verdict |
| --- | ---: | ---: | ---: | ---: | --- |
| Desktop Overview → Explorer | 433 / 441 / 398–444 | 934 / 949 / 913–950 | 30 / 30 | 0 / 0 | PASS |
| Desktop Change reference | 59 / 61 / 25–61 | 79 / 82 / 75–104 | 30 / 30 | 0 / 0 | PASS |
| Desktop Filter to empty | 32 / 33 / 30–33 | 60 / 100 / 54–101 | 30 / 30 | 0 / 0 | PASS |
| Desktop Inspect scatter | 27 / 35 / 22–35 | 67 / 70 / 64–71 | 30 / 30 | 0 / 0 | PASS |
| Desktop Expand 152 observations | 78 / 84 / 59–88 | 141 / 151 / 124–153 | 30 / 30 | 0 / 0 | PASS |
| Desktop Sort 152 rows | 44 / 46 / 36–46 | 138 / 157 / 126–185 | 30 / 30 | 0 / 0 | PASS |
| Mobile Overview → Explorer | 601 / 633 / 568–708 | 1019 / 1102 / 1011–1122 | 30 / 30 | 0 / 0 | PASS |
| Mobile Change reference | 199 / 208 / 71–212 | 247 / 261 / 240–331 | 30 / 30 | 0 / 0 | PASS |
| Mobile Filter to empty | 34 / 39 / 30–40 | 113 / 145 / 86–147 | 30 / 30 | 0 / 0 | PASS |
| Mobile Inspect scatter | 66 / 70 / 64–72 | 150 / 160 / 145–190 | 30 / 30 | 0 / 0 | PASS |
| Mobile Expand 152 observations | 66 / 73 / 55–100 | 240 / 295 / 226–300 | 30 / 30 | 0 / 0 | PASS |
| Mobile Sort 152 rows | 185 / 198 / 180–200 | 549 / 567 / 536–737 | 30 / 30 | 0 / 0 | PASS |

#### Failed trials and network investigation

- Preserved prior desktop Overview had 1 failed trials including warmups. No LCP observation.
- Preserved prior desktop Overview had 2 failed trials including warmups. No LCP observation.

The pre-fix matrix contains 720 valid measured trials across 24 series. The desktop Overview row uses a 30-trial repeat after waiting for the first LCP entry independently of the route-ready paint. That wait changes the browser resource observation cutoff when an LCP entry arrives late. The interrupted series and the two missing-LCP attempts remain recorded above and in the raw logs. A short legacy-CDP mobile table control also completed five measured trials and three warmups without a transport error. The clean 30-trial request-rule result recovered the mobile table acceptance gate. It could not isolate what produced the previous Chromium network notifications.

#### Sort investigation

The first full run measured mobile sort at 642 ms browser p95 with Playwright URL and row assertions active during paint. In five independent CPU profiles, the URL changed within 0.7–1.0 ms, the ordered table DOM appeared in 68–77 ms, and paint completed in 165–178 ms. The hottest sampled application frame was number formatting in the table render. In the controlled 30-trial repeat, moving the existing assertions after the browser paint mark brought mobile browser p95 to 198 ms while Playwright still measured 567 ms. Desktop sort passed the matching 30-trial repeat at 46 ms browser p95. Both original series remain in `.tmp/analytics-browser-timing-before-nav-fix/request-rule-report.json`. The measured app met the existing sort budget without a performance optimization.

Before the hydration fix, all 20 generated static JavaScript chunks were byte-identical to the saved PR #23 production build. The cold desktop Overview transport p95 rose from 167 KiB to 231 KiB in the revised collection, where the post-LCP cutoff sometimes included prefetch. The two figures have different observation cutoffs. Before the hydration fix, a paired comparison at the same network-idle cutoff transferred exactly the same bytes in all 40 route and device pairs, including five Overview pairs per device and three pairs per device for each other route. The paired desktop Overview was 236,704 bytes on both builds. This established the pre-fix transfer baseline. Raw pairs are retained in `.tmp/analytics-browser-timing-before-nav-fix/paired-js-transfer.json`.

### Final browser timing after the hydration fix

Measured commit `6503418647f555c269361f28dce17feda4c808bd` on Apple M4 with Chromium 148.0.7778.96. Each series has 30 valid measured trials and zero failures. All 36 warmups completed. Values are median / p95 / minimum–maximum in milliseconds.

| Profile | Scenario | Browser | Playwright | Cold LCP | Verdict |
| --- | --- | ---: | ---: | ---: | --- |
| Desktop | Overview | 38 / 43 / 35–45 | 65 / 73 / 64–97 | 68 / 76 / 64–76 | PASS |
| Desktop | Explorer | 166 / 202 / 94–448 | 173 / 239 / 158–451 | 128 / 200 / 92–448 | PASS |
| Desktop | Profile | 82 / 343 / 65–344 | 85 / 345 / 72–345 | 80 / 340 / 64–340 | PASS |
| Desktop | Comparison | 78 / 355 / 66–356 | 85 / 364 / 72–364 | 76 / 364 / 64–364 | PASS |
| Desktop | Lab | 86 / 91 / 76–98 | 93 / 98 / 85–143 | 84 / 92 / 72–92 | PASS |
| Desktop | Similarity | 98 / 152 / 85–382 | 105 / 162 / 94–384 | 100 / 152 / 88–384 | PASS |
| Desktop | Navigation | 418 / 433 / 393–443 | 916 / 933 / 902–933 | — | PASS |
| Desktop | Reference | 59 / 63 / 24–65 | 80 / 92 / 71–93 | — | PASS |
| Desktop | Filter | 32 / 33 / 30–33 | 70 / 84 / 56–85 | — | PASS |
| Desktop | Scatter | 26 / 33 / 17–33 | 65 / 69 / 47–72 | — | PASS |
| Desktop | Table | 55 / 70 / 38–72 | 118 / 134 / 99–136 | — | PASS |
| Desktop | Sort | 42 / 45 / 38–45 | 133 / 146 / 130–183 | — | PASS |
| Mobile | Overview | 553 / 562 / 526–564 | 554 / 565 / 526–568 | 560 / 1568 / 524–1568 | PASS |
| Mobile | Explorer | 1734 / 1754 / 1706–1784 | 2294 / 2339 / 2274–2417 | 1732 / 1752 / 1708–1784 | PASS |
| Mobile | Profile | 1567 / 1585 / 1545–1591 | 2032 / 2046 / 1570–2052 | 1564 / 1580 / 1544–1596 | PASS |
| Mobile | Comparison | 1583 / 1605 / 1570–1606 | 2045 / 2060 / 1610–2069 | 1584 / 1596 / 1572–1608 | PASS |
| Mobile | Lab | 1653 / 1674 / 1651–1687 | 2076 / 2109 / 2072–2144 | 1656 / 1676 / 1652–1688 | PASS |
| Mobile | Similarity | 1959 / 1974 / 1954–1980 | 2028 / 2047 / 2025–2069 | 1960 / 1976 / 1956–1980 | PASS |
| Mobile | Navigation | 591 / 629 / 570–681 | 1011 / 1075 / 995–1109 | — | PASS |
| Mobile | Reference | 198 / 219 / 117–232 | 246 / 283 / 238–437 | — | PASS |
| Mobile | Filter | 33 / 37 / 29–37 | 114 / 120 / 90–136 | — | PASS |
| Mobile | Scatter | 65 / 76 / 63–76 | 147 / 164 / 142–197 | — | PASS |
| Mobile | Table | 68 / 73 / 50–75 | 240 / 257 / 216–290 | — | PASS |
| Mobile | Sort | 182 / 199 / 173–199 | 539 / 600 / 522–731 | — | PASS |

## Regression gates

- Run lint, production build, Vitest, seed-only smoke and full Playwright with `BASE_URL` set to the running production-mode server. Existing browser suites cover deep links, invalid and empty search, Back and Forward, 320–1440 px reflow, keyboard inspection, responsive evidence and independent Recruitment state. The cross-route suite also verifies five-player comparison restoration on reload and the incomplete Sterling profile in Data Lab.
- Run the [checksum-backed public similarity protocol](../data/V5_PUBLIC_SIMILARITY_VALIDATION.md) against the checksum-pinned private inputs. Require zero parity failures and rank changes across 22,650 directed comparisons, 158,550 contributions and 906 filter checks. Verify frozen Salah and synthetic V3 SHA-256 values. Keep the 2,571-profile research corpus and raw traces outside public routes, Git and Vercel.
- Require exact-head CI and independent review for each integration. Record the merged SHA separately from the release candidate and live SHA.

Final Node 22 lint, production build, seed-only smoke, 51 Chromium browser tests and nine separately run cross-route cases passed. Vitest passed 180 tests with three skips. Offline parity verified zero failures and zero rank changes across 22,650 directed comparisons, 158,550 contributions and 906 filter checks. The two frozen artifacts matched their published hashes.

| Frozen artifact | SHA-256 |
| --- | --- |
| Salah study release | `08859017c024dd07261808506f801d704e63810b6d92bc7ba677cde5ea30a254` |
| Synthetic V3 fixture | `d0a279644b5a7026a693360ae9507b41b49d0a18f5a2db42af168f8ebc610d46` |

## Owner manual checklist and known limitations

Use the reviewed local build or an explicitly approved test URL. Prepend its origin to each path below. Record the tested SHA, date, device, OS, browser and assistive technology versions, exact URL, action, expected behavior, actual behavior and severity. Save screenshots or speech notes without personal information. Use PASS, FAIL, or UNRESOLVED. If a platform is unavailable, record the reason. Use consented, anonymized scout notes.

| Check | Actions and expected outcomes | Verdict |
| --- | --- | --- |
| macOS VoiceOver with Safari | Open `/dashboard/recruitment/similarity?av=1&similarityReference=120353&similarityCandidate=3322`. Use VoiceOver and keyboard to reach Candidate filters and the ranked table. Read a row with header context, open candidate evidence, and read a measurement, denominator, signed difference and contribution. Open `/dashboard/recruitment/lab`, Tab to the plot, use arrows then Enter, and activate Return to inspection control. Speech identifies the controls and measurements, focus returns to the same point, and the observation table offers equivalent player values. | UNRESOLVED |
| Windows NVDA with Chrome or Firefox | Repeat the Similarity and Lab steps above with NVDA. Use focus mode for chart controls if needed. Apply a nonsense candidate search and hear or discover the resulting zero-match status. In `/dashboard/recruitment/comparison?players=120353,3322,118,8278,19392`, check header association while navigating across the measurement table. | UNRESOLVED |
| Physical touchscreen | On a phone, open `/dashboard/recruitment/lab`. Tap an isolated point, near an overlap and near the plot edge. Verify the correct inspector or nearby-player chooser appears. Choose, cancel and scroll through the plot. Verify scrolling does not select a player and the observation table remains usable. Open the Similarity URL above and read the same contribution in the narrow evidence cards. | UNRESOLVED |
| Zoom and text scaling | At a 1280 CSS-pixel desktop viewport, open the Similarity, Lab and Comparison URLs above. Test 200% text scaling and 400% browser zoom. Tab through navigation, filters, table regions and Lab inspector return. Require visible focus, all controls reachable, intact evidence and horizontal scrolling confined to designated table regions. Record the effective CSS viewport and any clipped content. | UNRESOLVED |
| Independent scout | Give the scout `/dashboard/recruitment/similarity?av=1&players=120353,3322,118,8278,19392&reference=3322`. Ask them to choose a reference, filter candidates, explain an overall rank and one contribution, locate an unavailable measure via the incomplete-profile path at `/dashboard/recruitment/profile?player=11066&section=performance`, open focused Comparison and restore the saved five players. Record elapsed time, unaided completion per task, interpretation errors and any help requested. | UNRESOLVED |

### Intermittent browser failures

| Observation | Original evidence | Controlled reproduction | Verdict |
| --- | --- | --- | --- |
| Navigation hydration | The failed dev-mode CI attempt on `601626e` reported an `aria-current` mismatch between the Overview-active server DOM and a Lab-active client. The same run passed on rerun. Final CI on `8149ceb` reproduced that mismatch in two journeys, with Data Lab and Explorer as the expected destination in the two traces. This narrows the cause to the shared navigation rendering pathname-dependent active markers while its Suspense boundary is still hydrating and a sibling link has already changed the route. | Before the fix, 0/20 production serial failures, 0/20 production four-worker failures and 0/20 CI-style dev four-worker failures. In final hosted CI before the fix, 2/50 journeys failed on the same mismatch. | PASS after targeted fix and verification |
| Profile → Back → Lab inspector | The original local production-mode attempt had 49/50 passes. It observed the Lab inspector after Back, resolved Add to Comparison, then reported unstable and detached DOM. The timeout snapshot showed the Profile heading. This identifies a route or DOM transition during interaction. It does not establish a shared cause with the hydration mismatch or indicate a transport error. | 0/20 production serial failures, 0/20 production four-worker failures, 0/20 CI-style dev four-worker failures. | UNRESOLVED |

Each repeat used the existing assertions and zero retries. After the hosted reproduction, a new regression failed before the fix on the server-rendered active marker. The fix gives the server and first hydration render the same neutral current-page state. Once the shell hydrates, it applies the existing pathname-derived marker. Links and URL-state logic are unchanged. The new test verifies exactly one active marker after hydration, after navigation into Data Lab and Explorer, and after Back. It and the four related dev-mode cases passed with the original browser-warning checks intact. The local Lab inspector handoff still has no justified app patch. The original CI failure log, baseline local transcript excerpt and repro logs are retained under ignored `.tmp/phase-8-3d3-original/` and `.tmp/phase-8-3d3-repro/`. The local excerpt is retained from the original transcript because the subsequent Playwright run replaced the original output directory. [Original CI attempt](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/47935011713/attempts/1) · [Hosted reproduction before fix](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/48103529324)


Chromium and axe cover representative states. They do not establish WCAG conformance. Dense tables require local horizontal scrolling on narrow screens. The 2017/18 reference has 152 published profiles, of which 151 fit the complete-case distance. The study supports statistical proximity within that cohort. Recruitment effectiveness remains unestablished and weight sensitivity reached 60% top-five overlap in the worst case.

An unusable required journey, inaccessible evidence without an equivalent, persistent budget misses, parity or attribution failure, and unverified safeguards block release readiness. Escalate unavailable manual evidence to the owner before a release decision.

## Final acceptance verdicts

| Gate | Verdict | Evidence or action |
| --- | --- | --- |
| Starting SHA, base and mergeability | PASS | Verified the live base and clean starting draft against GitHub. Independent review of the updated draft remains required. |
| GitHub application and dbt CI | PASS | Verified the starting run. Application and dbt also passed on the fix and regression-test head. Latest exact-head evidence is tracked in the [PR checks](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/pull/24/checks) and final PR handoff. |
| Deployment restrictions and production target | PASS | Checked the saved Vercel Ignored Build Step, branch restrictions and the production deployment ID. |
| Lint, unit, build and seed-only smoke | PASS | Node 22 final local checks passed, with 180 unit tests and three explicit skips. |
| Full Chromium and cross-route acceptance | PASS | 51 production-mode browser tests and nine separate cross-route cases passed. |
| Frozen artifacts and offline parity | PASS | Both SHA-256 values matched. Zero numerical parity failures and rank changes. |
| Browser timed render, LCP and interactions | PASS | 24 post-fix series and 720 valid measured trials met the original timing ceilings. The throttled-mobile Lab table had 30 valid trials and zero failures. |
| Static JavaScript growth | PASS | The hydration fix added 94 uncompressed bytes across the generated static JavaScript chunks. |
| Like-for-like route transfer growth | PASS | All 40 post-fix desktop and mobile comparisons added 58 transferred bytes at the same network-idle cutoff, below the original cap. Raw data are in `.tmp/analytics-browser-timing/post-fix-js-transfer.json`. |
| Navigation hydration mismatch | PASS | The hosted recurrence identified the active-marker mismatch. The focused regression failed before the fix and passed after it. |
| Earlier Data Lab handoff timeout | UNRESOLVED | 0/60 controlled reproductions. The prior DOM detachment remains unexplained. |
| Earlier Chromium network interruptions | UNRESOLVED | Clean final mobile data and short legacy control. The historic transport trigger remains unknown. |
| Owner accessibility, physical touch and scaling | UNRESOLVED | Execute the owner checklist and record platform availability and evidence. |
| Independent scout testing | UNRESOLVED | Execute and record the consented scout tasks. |
| Integration recommendation | PASS | The evidence PR is suitable for independent integration review. Merge requires owner authorization. |
| Production release recommendation | UNRESOLVED | Hold for manual evidence and disposition of the open reliability findings. No release SHA has owner authorization. |

## Manual release and rollback

1. Record the separately authorized release SHA from reviewed, merged and green `main`, the prior healthy deployment ID, and the associated test evidence. No release SHA has been authorized for this milestone.
2. Verify the exact clean checkout, project and team, linked repository root, effective Node version, production branch, production environment variable names and scopes, branch restrictions and saved Ignored Build Step. Record the active production alias and ensure the rollback target is Ready. Use the [repository release policy](../../README.md#manual-production-release-policy).
3. Under explicit release authorization, run `vercel deploy --prod --skip-domain` from the reviewed checkout to create a production-targeted build without assigning production domains, then confirm its commit and run smoke on the deployment URL. Verify all six Analytics routes, Similarity evidence and rank, Historical Salah attribution and licenses, frozen hashes from the approved source, and the existing recommendation flow. Run `vercel promote <verified-deployment-url>` only after those checks pass. [Vercel CLI deploy options](https://vercel.com/docs/cli/deploy)
4. Verify public alias and SHA, rerun smoke and monitor 5xx and browser errors at promotion and after 30 minutes. If critical smoke fails, the alias or commit differs, attribution or evidence is missing, or a new defect prevents a required journey, run `vercel rollback <prior-production-deployment-url>` to restore the recorded deployment. Confirm the restored alias and rerun smoke.
