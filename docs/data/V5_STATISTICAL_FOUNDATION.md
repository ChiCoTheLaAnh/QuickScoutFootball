# V5 statistical foundation validation

Phase 8.2A was built from GitHub main `3538b1f0dae98b4b340d2cbfc63ec3938418a9de` after foundation PR #13 and feasibility PR #14 merged in that order. The release boundary is an offline, versioned historical snapshot and a provider-independent TypeScript engine.

## Rebuild and provenance

To create the local inputs on a fresh checkout, run the existing rebuild with Python 3.9+ and the repository's Node dependencies.

```sh
python3 -B research/wyscout2017/pipeline.py
python3 -B research/statistical-foundation/build_snapshot.py
```

With the CSV and versioned snapshot already present, run full Python–TypeScript parity in one command. The command regenerates the TypeScript evidence and fails on truncated arrays, malformed rows, missing cohorts or target rows, and mismatched calculations.

```sh
bash research/statistical-foundation/check-parity.sh
```

The existing event pipeline verifies the seven pinned source SHA-256 hashes before rebuilding. This run reused a read-only linked cache. The source CSV SHA-256 reproduced the pinned value `6e37e395927a7550d87a4933ccc6713516b4625eb778ed9cbc2182ddff71af48`. The generated versioned JSON database is `.tmp/statistical-foundation/wyscout.big-five.2017-18.v1.json`, SHA-256 `dbb5a7d334c77e812f8162f3b7052b81eb83d11b7f8cef2f48871a263f6c8341`. The research adapter verifies the exact database bytes when opening it. [Source manifest and item credits](../../research/wyscout2017/sources.json) · [Historical pipeline and methodology](../../research/wyscout2017/README.md)

The database covers 1,826 domestic fixtures across five leagues, 2,571 unique player-season rows, and 2,695 observed club stints. 124 players have multiple club or competition associations. A stint key combines player, club, competition and provider competition-season. It represents observed membership at that grain. Separate returns to the same club within one competition-season cannot be distinguished by this build. Metric rates use pooled events and exposure, with no reuse of the current-club field. [Rebuild](../../research/statistical-foundation/build_snapshot.py) · [Runtime schema](../../src/lib/statistics/snapshot.ts)

The [registry](../../research/statistical-foundation/wyscout-registry.v1.json) defines seven Wyscout measures, their units, denominators, categories and missingness policies. An observed zero is an explicit numeric value. Of 17,997 metric observations, 3,330 were zero and 13,963 positive. The remaining 704 were unavailable: 629 due to exposure quarantine, 54 due to zero exposure, 14 due to a team-score reconciliation failure and seven due to zero pass attempts. Unsupported metrics remain unavailable. Observed zeros are counts under the event attribution rules and may understate actual activity where anonymous events occurred. Age, contract, transfer fees, xG and xA remain outside this historical analytical input.

## Reference cohorts and methods

| Cohort | Eligibility | Eligible for percentiles | Complete for similarity |
| --- | --- | ---: | ---: |
| `wyscout.forwards.v1` | Publisher Forward, at least 1,200 reliable regulation minutes | 249 | 247 |
| `wyscout.midfielders.v1` | Publisher Midfielder, at least 1,200 reliable regulation minutes | 470 | 463 |
| `wyscout.wide-forwards.v1` | Forward rule plus the frozen wide eligibility rule of at least 100 qualifying attacking-half origins, complete origin evidence and at least 60% wide origins | 152 | 151 |

Each percentile reference uses the nonmissing observations for that metric. The formula is 100 × (number below + half the number tied) / reference size. Similarity fits means and population standard deviations on the complete cases for all seven metrics, including the target when eligible. Ordinary Euclidean weights each standardized feature equally. Category-weighted Euclidean divides each of six equal category weights among its features. Cosine uses one minus the cosine of centered, standardized vectors. Per-feature contributions sum to the squared distance for Euclidean methods or the distance for cosine. Candidate filtering and target exclusion occur after fitting. A club and competition filter must match the same stint. Evidence gaps cover missing observations, unsupported metrics, ineligible profiles, fewer than 20 reference observations, constant features, zero cosine norm and empty candidate sets. [Engine](../../src/lib/statistics/engine.ts) · [Adapter and rule IDs](../../research/statistical-foundation/wyscout-adapter.ts)

The thresholds are fixed analytical choices for this historical experiment. Publisher Forward and Midfielder classifications define broad positional populations. Tactical roles remain unvalidated, and the wide threshold measures on-ball origins. Historical club filters select players with an observed association at that club. Their metrics describe pooled season activity across all observed stints. Computational agreement establishes arithmetic reproducibility. Recruitment effectiveness requires an independent evaluation with scouts and relevant outcomes.

## Independent validation and runtime

Python recomputed all 17,997 stored observations from the rebuilt count and exposure CSV. It independently used reference means and population standard deviations, explicit tie counts and dot-product cosine. It matched 6,097 percentile/value-availability results and 25,830 ordered top-ten neighbors with distances and 180,810 feature contributions at absolute or relative tolerance of 1e-10. A separate golden check matched all wide-forward percentiles and Salah's top ten ranks and distances for the three methods against the frozen release at its published precision. TypeScript verified 2,583 club/competition filtered rankings against the corresponding unfiltered subsets, retaining their reference sizes and exact scores. Unit tests exercise ties, zero and missing values, zero exposure, sparse cohorts, duplicate identities, constant and zero-norm vectors, and multi-club candidate filtering. [Python validation](../../research/statistical-foundation/validate.py) · [TypeScript validation and benchmark](../../src/lib/statistics/historical-validation.test.ts) · [Regression tests](../../src/lib/statistics/foundation.test.ts)

The frozen Salah study SHA-256 remains `08859017c024dd07261808506f801d704e63810b6d92bc7ba677cde5ea30a254`. The synthetic V3 SHA-256 remains `d0a279644b5a7026a693360ae9507b41b49d0a18f5a2db42af168f8ebc610d46`.

| Cohort | Fit and schema validation (ms) | Queries per method | Category p50/p95 (ms) | Euclidean p50/p95 (ms) | Cosine p50/p95 (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Forwards | 16.13 | 247 | 0.069 / 0.117 | 0.068 / 0.116 | 0.068 / 0.109 |
| Midfielders | 10.45 | 463 | 0.132 / 0.144 | 0.130 / 0.148 | 0.131 / 0.157 |
| Wide forwards | 7.61 | 151 | 0.039 / 0.044 | 0.039 / 0.042 | 0.039 / 0.042 |

Single local macOS arm64 run on Node 20.20.0. Each successful timed query scores, explains and sorts the full candidate list. Fit includes schema validation. File I/O, serialization and HTTP are outside the fit and query timings. These are local runtime measurements; the wider cohorts include the wide-forward group, so their results are not independent observations.

## Sensitivity experiments

The [fixed protocol](../../research/statistical-foundation/sensitivity-plan.v1.json) was committed as `9dc762f` before execution. The screening thresholds were median top-five and top-ten overlap of at least 80%, median Spearman of at least 0.90, at least 95% eligible complete-case coverage and at least 95% coverage for each eligible metric. The percentile tolerance was a worst-metric p95 absolute shift of at most 10 percentile points. These are screening thresholds for this study.

```sh
python3 -B research/statistical-foundation/sensitivity.py > .tmp/statistical-foundation/sensitivity.v1.json
```

### Minimum exposure

Each variant fits the complete reference at its own minimum exposure, then ranks only targets and candidates shared with the 1,200-minute fit. Overlap is shared neighbors divided by five or ten. Spearman uses the entire common candidate order and averaged ranks for ties. Minimum overlap and minimum rho can occur for different targets. The 900-minute wide group uses the pinned event archive to recover origin completeness. At 1,200 minutes it reproduces the frozen wide membership exactly.

| Cohort | Variant minutes | Eligible / complete | Shared targets | Median top 5 / top 10 / rho | Worst top 5 / top 10 / rho |
| --- | ---: | ---: | ---: | --- | --- |
| Forwards | 900 | 309 / 307 | 247 | 100% / 100% / 0.99957 | 80% / 80% / 0.99838 |
| Forwards | 1,200 baseline | 249 / 247 | — | — | — |
| Forwards | 1,500 | 213 / 211 | 211 | 100% / 100% / 0.99932 | 80% / 80% / 0.99731 |
| Midfielders | 900 | 561 / 554 | 463 | 100% / 100% / 0.99960 | 80% / 80% / 0.99799 |
| Midfielders | 1,200 baseline | 470 / 463 | — | — | — |
| Midfielders | 1,500 | 391 / 384 | 384 | 100% / 100% / 0.99994 | 80% / 90% / 0.99961 |
| Wide forwards | 900 | 185 / 184 | 151 | 100% / 100% / 0.99896 | 80% / 90% / 0.99769 |
| Wide forwards | 1,200 baseline | 152 / 151 | — | — | — |
| Wide forwards | 1,500 | 128 / 127 | 127 | 100% / 100% / 0.99874 | 80% / 80% / 0.99586 |

All six variants met the median screen. Eligibility still changed substantially. Relative to 1,200 minutes, lowering the cutoff included 60 forwards, 91 midfielders and 33 wide forwards, while raising it excluded 36, 79 and 24 respectively. Shared-population overlap excludes those eligibility effects. Complete-case coverage and the lowest per-metric coverage were at least 98.2% in all nine populations.

### Category weights

At 1,200 minutes, each of six categories is perturbed individually by −20% and +20%, then all category weights are renormalized to sum to one. Within-category feature shares are preserved. The table reports componentwise minima over the 12 scenarios per cohort. The saved experiment JSON retains all 36 scenario rows.

| Cohort | Targets per scenario | Passing scenarios | Lowest scenario medians, top 5 / top 10 / rho | Worst target, top 5 / top 10 / rho |
| --- | ---: | ---: | --- | --- |
| Forwards | 247 | 12 / 12 | 100% / 100% / 0.99776 | 60% / 70% / 0.99016 |
| Midfielders | 463 | 12 / 12 | 100% / 100% / 0.99870 | 60% / 70% / 0.99094 |
| Wide forwards | 151 | 12 / 12 | 100% / 100% / 0.99729 | 60% / 70% / 0.98811 |

High whole-list correlation can coexist with replacing two of five shortlist names or three of ten for an individual target. Treat fine-grained ordering as sensitive near shortlist cutoffs. These scenarios probe individual category changes. Simultaneous weight changes and other seasons are untested.

### Percentile reference sizes

A seeded 20% target holdout at 1,200 minutes is excluded from all reference fits. For each metric and supported size, 200 samples are drawn without replacement from the remaining nonmissing values using seed 82015. Deviations are measured against the full nonmissing held-in pool. Each cell is the largest metric-level p95 absolute error in percentile points. An em dash indicates at least one metric lacked sufficient held-in observations.

| Cohort (holdout) | 20 | 30 | 50 | 75 | 100 | 120 | 150 | 200 | 300 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Forwards (50) | 19.87 | 15.28 | 11.12 | 8.48 | 6.66 | 5.15 | 3.39 | — | — |
| Midfielders (94) | 19.41 | 15.28 | 11.09 | 8.60 | 7.26 | 6.49 | 5.49 | 4.27 | 2.25 |
| Wide forwards (31) | 18.72 | 15.23 | 10.17 | 6.36 | 3.84 | 0.68 | — | — | — |

For this dataset, recommend at least **75 nonmissing observations per displayed metric** and **95% coverage** within the eligible group. Prefer **100+** where feasible. The implementation’s existing floor of 20 prevents smaller fits and still permits exploratory reference sizes with roughly 19–20 points of p95 error in this experiment. It is an evidence floor, not a display-quality threshold. Use the validated complete-case populations for similarity and require at least 95% eligible complete cases as a coverage check. The percentile subsampling experiment does not establish a minimum similarity sample size. The near-census wide-forward draw of 120 is expected to track its finite held-in pool closely. These point estimates come from one season and one fixed holdout and do not capture out-of-season distribution shift or missing-not-at-random bias. [Experiment code and complete scenario output format](../../research/statistical-foundation/sensitivity.py)

## Publication review

The pinned Figshare item metadata identifies CC BY 4.0 on all seven inputs. The license permits attributed adaptation and grants covered database rights. Any broader release needs item-level author and source credits, license links, a description of the changes, and a review of the named-player surface and outbound export. The broader snapshot is marked research-only and generated under the existing Git- and Vercel-ignored `.tmp/` path. No production page, route, or export loads it. Future providers supply separate snapshots with their own metric identifiers, provenance and publication review. The schema rejects definitions from a different provider within a snapshot. [Figshare collection](https://figshare.com/collections/Soccer_match_event_dataset/4415000) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Item-level credits](../../research/wyscout2017/sources.json)
