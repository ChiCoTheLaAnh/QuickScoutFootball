# Phase 8.3C.2A public similarity validation

December 6, 2026. Validation is scoped to the existing 2017/18 public Wyscout wide-forward cohort. The integration baseline is `27b119d0434d44ad3f440e0d8f623eed569d9501`, with passing main CI [47485315341](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/47485315341). The [protocol](../../research/statistical-foundation/similarity-protocol.v1.json) was committed at `a283262`, with the published display-label mapping recorded in `f8f060f` before the parity run.

## Release gates

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Data lineage, definitions and eligibility | PASS | All 152 released IDs and historical stints reconciled with the pinned CSV and research snapshot. All seven released values agree with the snapshot at release precision. |
| Frozen Salah parity | PASS | All 150 category ranks, 150 distances and 1,050 contributions reproduce at the prescribed precision. |
| All-target Python and TypeScript parity | PASS | All 22,650 directed pairs and 158,550 feature contributions passed. No failed comparisons. |
| Ranking stability and fixed fit | PASS | Zero rank changes under release rounding or input reversal. All 906 candidate-filter checks passed. |
| Publication rights | PASS | All seven pinned DOI records declare CC BY 4.0. This verdict covers the specified attributed historical measures and similarity outputs. |
| Overall validation | PASS | The existing 152-player cohort supports arbitrary-target discovery within the publication conditions below. Independent milestone review and separate implementation approval still apply. |

## Data lineage and method

The public JSON and the research evidence derive from the seven [pinned Figshare inputs](../../research/wyscout2017/sources.json) and the same 2017/18 domestic event pipeline. The CSV and snapshot digests were verified before use. Numeric Wyscout IDs, historical stint membership, season, minutes, origin counts, and observed/unavailable values reconcile. The release decodes literal Unicode escapes in 41 player display names. That transformation leaves IDs and stints intact. Eligible profiles are forwards with at least 1,200 reliable regulation minutes, at least 100 qualifying attacking-half origins, at least 60% wide origins and complete origin evidence as established by the frozen release rebuild.

The seven [registry definitions](../../research/statistical-foundation/wyscout-registry.v1.json) map to the seven released metrics in the same order. Goals exclude penalties. Non-penalty shots use the provider event attribution rules. Shots on target include penalties. Key passes count Wyscout tag 302. Progression counts completed open-play passes that advance at least 10 provider x-axis points. Pass completion uses event-type 8 successes divided by attempts. Interceptions count tag 1401. Rates use reliable regulation minutes. Historical club filters apply to observed stints, while rates pool the player's eligible season activity across stints. The public dimension labels “Forward passing” and “Passing efficiency” map to the registry's progression and passing-efficiency categories.

There are 151 complete profiles (99.34%) and 150 rankable candidates per eligible target. Raheem Sterling's non-penalty goals value is withheld because of unresolved score reconciliation. He retains his six other observations and is ineligible as a similarity target or ranked candidate. All other metrics have 152 observations. Zeros are retained.

Fit population means and standard deviations once over the 151 complete profiles, including the selected target. Let the standardized candidate-minus-target difference for feature i be Δᵢ. Its squared-distance contribution is wᵢΔᵢ². Distance is the square root of the sum of those contributions. Each of six categories has weight 1/6. Non-penalty shots and shots on target share the shooting weight at 1/12 each. Filters and target exclusion are applied after fitting.

| Metric | Released mean | Population SD |
| --- | ---: | ---: |
| Non-penalty goals /90 | 0.278107914 | 0.169829614 |
| Non-penalty shots /90 | 2.247032483 | 0.786663793 |
| Shots on target /90 | 0.933181212 | 0.377901283 |
| Tagged key passes /90 | 0.466242947 | 0.327844789 |
| Completed open-play forward-progress passes /90 | 4.037661589 | 2.124011964 |
| Pass completion (%) | 75.368261861 | 5.340667691 |
| Tagged interceptions /90 | 2.301378669 | 0.822019580 |

## Reproduction and numerical results

Install locked Node dependencies with `npm ci`. Use the existing checksum-verified snapshot and CSV, or rebuild them using the [statistical foundation instructions](V5_STATISTICAL_FOUNDATION.md). From the repository root run:

```sh
bash research/statistical-foundation/check-public-similarity.sh \
  /path/to/wyscout.big-five.2017-18.v1.json /path/to/player_seasons.csv
```

The normal Vitest suite runs the release-only TypeScript regression. The offline command exports the engine evidence under Git- and Vercel-ignored `.tmp/similarity-validation/` and compares it to independent Python calculations over both the released values and rates recomputed from raw counts. The TypeScript test also calculates descriptive fit statistics over the same inputs. The engine's contribution and standardized-delta outputs are checked directly. Python uses pairwise differences divided by population spreads, which avoids the engine's separate centering of each player. Both frozen artifact hashes are verified by the command.

- Same-input tolerance is `1e-10` absolute or relative. Maximum absolute Python/TypeScript errors were `1.42e-14` in means, `8.88e-16` in population SDs, `3.55e-15` in standardized deltas, `1.78e-15` in distances and `7.99e-15` in contributions.
- Symmetry had zero observed error across reversed pairs, including contributions. The largest squared-distance reconciliation residual was `1.78e-15`. Reversing input rows preserved every rank, with maximum distance drift `2.22e-15`. Self-exclusion, incomplete references and candidates, and league, club, same-stint, exposure and empty-result filtering passed. Filtered rows keep the exact scores, feature evidence and overall ranks of the corresponding unfiltered rows.
- The six-decimal input quantization bound is ε = `5e-7`. Taking population SD is the norm of the centered vector divided by √N, so each SD changes by at most ε. With raw difference δ in standardized units and raw spread s, the standardized difference changes by at most b = (2ε + |δ|ε)/(s−ε). The distance bound is √Σwᵢbᵢ² and each contribution bound is wᵢbᵢ(2|δᵢ|+bᵢ). Add the predeclared arithmetic allowance and, for frozen output, its `5e-9` eight-decimal serialization allowance.
- Released versus unrounded maxima were `3.51e-8` in means, `2.35e-8` in spreads, `1.86e-6` in distances and `8.01e-6` in contributions. All were within the propagated bounds. The released calculation matches frozen Salah directly within `4.994e-9` for distance and `5.000e-9` for contribution. Comparing unrounded rates directly to the eight-decimal frozen outputs exceeds the serialization-only allowance in 150 distances and 982 contributions. Those differences are explained by input rounding and pass the combined bounds. The production candidate should use the published measurements at their existing precision.
- No overall ranks, top-five lists or top-ten lists changed. Seventeen adjacent directed-result gaps have overlapping conservative rounding intervals. No exact ties occurred. The tie regression uses shared minimum rank and numeric Wyscout ID as the stable display order, preserving distinct near ties. The research engine sorts identical scores by string ID, so a future public adapter must explicitly apply the numeric tie rule before filtering.

## Publication evidence

All seven Figshare version API responses resolved to their pinned version, file name and manifest author list. Their license fields returned null. The versioned landing-page requests returned empty bodies, so the license evidence comes from each **publisher-registered, version-specific DataCite DOI record** and the paper's Data Records section, which explicitly licenses the datasets under CC BY 4.0. DOI records identified the corresponding versioned Figshare landing pages and CC BY 4.0 rights URIs. A null API field supplies no license evidence by itself. [Data paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC6817871/#Sec5) · [Collection](https://figshare.com/collections/Soccer_match_event_dataset/4415000) · [CC BY 4.0 legal code](https://creativecommons.org/licenses/by/4.0/legalcode.en)

| Pinned input | Credited creators | Version and license evidence |
| --- | --- | --- |
| Events v1 | Luca Pappalardo, Emanuele Massucco | [Figshare record](https://api.figshare.com/v2/articles/7770599/versions/1) · [DOI metadata](https://api.datacite.org/dois/10.6084/m9.figshare.7770599.v1) |
| Matches v1 | Luca Pappalardo, Emanuele Massucco | [Figshare record](https://api.figshare.com/v2/articles/7770422/versions/1) · [DOI metadata](https://api.datacite.org/dois/10.6084/m9.figshare.7770422.v1) |
| Players v3 | Luca Pappalardo, Emanuele Massucco | [Figshare record](https://api.figshare.com/v2/articles/7765196/versions/3) · [DOI metadata](https://api.datacite.org/dois/10.6084/m9.figshare.7765196.v3) |
| Teams v3 | Luca Pappalardo, Emanuele Massucco | [Figshare record](https://api.figshare.com/v2/articles/7765310/versions/3) · [DOI metadata](https://api.datacite.org/dois/10.6084/m9.figshare.7765310.v3) |
| Competitions v4 | Luca Pappalardo, Emanuele Massucco | [Figshare record](https://api.figshare.com/v2/articles/7765316/versions/4) · [DOI metadata](https://api.datacite.org/dois/10.6084/m9.figshare.7765316.v4) |
| Event identifier mapping v1 | Luca Pappalardo | [Figshare record](https://api.figshare.com/v2/articles/11743836/versions/1) · [DOI metadata](https://api.datacite.org/dois/10.6084/m9.figshare.11743836.v1) |
| Tag identifier mapping v1 | Luca Pappalardo | [Figshare record](https://api.figshare.com/v2/articles/11743818/versions/1) · [DOI metadata](https://api.datacite.org/dois/10.6084/m9.figshare.11743818.v1) |

The records and data paper disclose no additional use restriction for the reviewed inputs. CC BY 4.0 §§2–4 permit attributed sharing and adaptation within the rights granted, including applicable database rights. The scoped use displays existing professional player names and historical public match-derived observations, then adds transparent calculated distances, ranks and feature contributions. Retain Wyscout collector credit, item-level authors and version links, the paper citation and license link, supplied notices and prior change disclosures. Disclose QuickScout's aggregation, exposure reconstruction, cohort selection, standardization and new arbitrary-target rankings. Avoid implying endorsement or adding restrictions to the licensed material. The license does not grant trademark, image, publicity or privacy rights. Keep logos, portraits, video, personal information beyond the existing historical surface, bulk export and broader data publication outside this review.

## Scope recommendation

Recommend Phase 8.3C.2B for the existing cohort and seven observed measurements after independent review and separate approval. Preserve the frozen Salah workflow. Use an empty reference picker with an optional Salah example, explicit eligibility and missingness, full-cohort ranks under shared URL candidate filters, feature evidence for selected candidates, and a collapsed unranked section. Reuse Comparison for the focused reference/candidate pair with restoration of the previous selection and a separate additive action.

The existing all-target sensitivity study qualifies the interpretation. Wide-forward single-category ±20% perturbations retained all median top-five and top-ten neighbors, yet the worst target retained only 60% of its top five and 70% of its top ten. Raising the minutes threshold to 1,500 removed 24 profiles and produced worst-case 80% top-five and top-ten overlap within the shared population. These are single-season descriptive results. Pooling leagues, missing event attribution, threshold and weight choices, and lack of contemporary or independent recruitment outcome validation limit their use. Similarity describes measured statistical proximity. Player quality, tactical fit, and recruitment suitability require separate evidence. [Sensitivity evidence](V5_STATISTICAL_FOUNDATION.md#sensitivity-experiments)
