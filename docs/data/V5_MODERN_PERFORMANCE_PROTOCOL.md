# V5 modern performance protocol v1

C1 is a research-only contract and synthetic proof. It starts from PR #25 at `e621255` independently of draft PR #26. Transfer evidence outreach and valuation remain deferred. Modern data intake and public release remain **UNRESOLVED**.

## Cohort and data contract

Pilot the Premier League using one provider, 380 expected completed fixtures in 2025/26 and independently reconciled 2026/27 finals through 2026-12-02 23:59:59.999 UTC. Audit 12 fixtures per season before a full pull. Use official final results and amendments as independent reference within permitted use. Retain fixture/player/club grain and effective club stints. Capture event time, provider availability or correction time when evidenced, and retrieval time separately.

The [synthetic contract](../../research/modern-performance/contract.ts) pins the scope and thresholds. Its schema accepts fictional IDs only. The [fixtures](../../research/modern-performance/contract.test.ts) exercise club moves, availability states, scoped observations and matched denominators.

| Candidate metrics | Definition and provider activation checks |
| --- | --- |
| Minutes, starts, appearances | Regulation exposure and lineup roles. Reconcile substitutions and dismissals under the provider clock. Unused substitutes have no played appearance. |
| Goals, shots, on target | Counts and per 90. Verify blocked shots and own-goal handling. Hold non-penalty goals until the scored penalty split is confirmed. |
| Assists, key passes | Counts and per 90. Record provider overlap and assist attribution rules. Keep each provider's definition separate. |
| Pass attempts, completions | Counts and pooled completed/attempted percent. Audit denominator scope and withhold the rate if only rounded percentages are available. |
| Take-ons, tackles, interceptions | Provider-qualified counts and per 90. Use pooled successes/attempts for take-on percentage after checking both fields. Generic duels provide no dedicated aerial observation. |
| Deferred | Player xG/xA, progression, aerial rates, keeper ranking and tactical roles require separate definitions and coverage. |

Each real provider registry version must name its metric IDs, source fields, definitions, units, denominators, applicability, exposure, comparability group and cleared output surfaces before validation. Preserve observed zero, missing, not applicable and quarantined. Aggregate counts and exposure over the same observed fixtures, disclose contributing coverage and withhold zero denominators. Use separate modern and Wyscout comparability groups.

## Quality and statistics gates

- Reconcile every expected final, with zero duplicate keys or unresolved accepted identities. Sample windows, club tiers, a promoted club, substitutions, dismissals and penalties. Require 98% participating player-fixture coverage, 95% reliable exposure and 95% core field availability within each supported role and season. Report losses, zeros and nulls by club, role and window.
- Classify broad positions only with 80% position-known minutes and 60% dominance within known minutes. Start at 1,200 reliable minutes in 2025/26 and 900 in 2026/27. Test 600 and 1,200 around the observed-season default.
- Use tie-aware percentiles within fixed provider/competition/season/position cohorts with at least 30 eligible nonmissing players. Require p95 absolute percentile movement at most 10 points under exposure and matchweek-block resampling. Use category-weighted standardized Euclidean similarity, at least 40 complete profiles and 95% complete-case coverage. Under exposure and ±20% category-weight checks require median top-five and top-ten overlap at least 80% and median Spearman at least 0.90. Suppress target results falling below 60% top-five overlap in any scenario. Validate ties, feature contributions, self-exclusion and filter invariance. Independently review scout usefulness before release.

## Entitlement and implementation sequence

Before C2 real intake, record written provider and rights-holder authority covering both seasons, endpoints, collection method, retention period, local users and analytical use, attribution, backups and deletion. Obtain separate clearance for named display, percentiles, similarity, brief evidence and each export or API surface. No provider contact, trial enrollment or purchase is required for synthetic work. [Phase 8.1 provider comparison and costs](V5_PROVIDER_FEASIBILITY.md)

- **C2** begins with the single-provider CLI, staged private manifests and synthetic quota/replay checks after C1 review. Retain source hashes and rights references, guard request headroom, and collect real samples only after written entitlement and owner approval. API-Football Pro is the first core candidate at advertised $19/month. Sportmonks starts at €29/month if definitions or rights favor it. Archive and publication prices are unverified. Budget $0 for C1.
- **C3** adds separate dbt fixture, club-stint and player-season facts in isolated Postgres. Test corrections, failures, duplicate claims and exact rebuild hashes before a manual private Airflow proof. Keep legacy ingestion and mart contracts.
- **C4–C5** introduce a rights-filtered versioned read model, first Overview and Data Lab, then Explorer, Profile and Comparison, then gated Similarity and Recruitment Briefs. Scope modern state to dataset, registry and cutoff. Require independent review, approved output rights and separate production authorization.

GO for an entitled private sample only after owner approval and written grants. GO for an individual output only after data, statistical and rights gates pass. NO-GO when intended rights are denied or both candidate feeds fail a required gate. Missing evidence leaves the relevant decision UNRESOLVED.
