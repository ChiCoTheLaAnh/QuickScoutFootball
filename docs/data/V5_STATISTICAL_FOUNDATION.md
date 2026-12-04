# V5 statistical foundation validation

Phase 8.2A was built from GitHub main `3538b1f0dae98b4b340d2cbfc63ec3938418a9de` after foundation PR #13 and feasibility PR #14 merged in that order. The release boundary is an offline, versioned historical snapshot and a provider-independent TypeScript engine.

## Rebuild and provenance

From repository root, run with Python 3.9+ and the repository's Node dependencies:

```sh
python3 -B research/wyscout2017/pipeline.py
python3 -B research/statistical-foundation/build_snapshot.py
V5_VALIDATION_OUTPUT=.tmp/statistical-foundation/typescript.json npm test -- src/lib/statistics/historical-validation.test.ts
python3 -B research/statistical-foundation/validate.py .tmp/statistical-foundation/typescript.json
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

The thresholds are fixed analytical choices for this historical experiment. Broad publisher roles are an imperfect tactical proxy, and the wide threshold measures on-ball origins. Rankings support comparative statistical screening and require football review before real recruitment use.

## Independent validation and runtime

Python recomputed all 17,997 stored observations from the rebuilt count and exposure CSV. It independently used reference means and population standard deviations, explicit tie counts and dot-product cosine. It matched 6,097 percentile/value-availability results and 25,830 ordered top-ten neighbors with distances and all seven feature contributions at absolute or relative tolerance of 1e-10. A separate golden check matched all wide-forward percentiles and Salah's top ten ranks and distances for the three methods against the frozen release at its published precision. TypeScript verified 2,583 club/competition filtered rankings against the corresponding unfiltered subsets, retaining their reference sizes and exact scores. Unit tests exercise ties, zero and missing values, zero exposure, sparse cohorts, duplicate identities, constant and zero-norm vectors, and multi-club candidate filtering. [Python validation](../../research/statistical-foundation/validate.py) · [TypeScript validation and benchmark](../../src/lib/statistics/historical-validation.test.ts) · [Regression tests](../../src/lib/statistics/foundation.test.ts)

The frozen Salah study SHA-256 remains `08859017c024dd07261808506f801d704e63810b6d92bc7ba677cde5ea30a254`. The synthetic V3 SHA-256 remains `d0a279644b5a7026a693360ae9507b41b49d0a18f5a2db42af168f8ebc610d46`.

| Cohort | Fit and schema validation (ms) | Queries per method | Category p50/p95 (ms) | Euclidean p50/p95 (ms) | Cosine p50/p95 (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Forwards | 16.13 | 247 | 0.069 / 0.117 | 0.068 / 0.116 | 0.068 / 0.109 |
| Midfielders | 10.45 | 463 | 0.132 / 0.144 | 0.130 / 0.148 | 0.131 / 0.157 |
| Wide forwards | 7.61 | 151 | 0.039 / 0.044 | 0.039 / 0.042 | 0.039 / 0.042 |

Single local macOS arm64 run on Node 20.20.0. Each successful timed query scores, explains and sorts the full candidate list. Fit includes schema validation. File I/O, serialization and HTTP are outside the fit and query timings. These are local runtime measurements; the wider cohorts include the wide-forward group, so their results are not independent observations.

## Publication review

The pinned Figshare item metadata identifies CC BY 4.0 on all seven inputs. The license permits attributed adaptation and grants covered database rights. Any broader release needs item-level author and source credits, license links, a description of the changes, and a review of the named-player surface and outbound export. The broader snapshot is marked research-only and generated under the existing Git- and Vercel-ignored `.tmp/` path. No production page, route, or export loads it. Future providers supply separate snapshots with their own metric identifiers, provenance and publication review. The schema rejects definitions from a different provider within a snapshot. [Figshare collection](https://figshare.com/collections/Soccer_match_event_dataset/4415000) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Item-level credits](../../research/wyscout2017/sources.json)
