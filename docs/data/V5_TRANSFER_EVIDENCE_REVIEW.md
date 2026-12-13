# Phase 8.5A independent review and 8.5B preparation

Reviewed baseline `91770c3`, based on the PR #25 merge `e62125581883d505ae51ca050609a67a30665e15`. The [preregistration](V5_TRANSFER_EVIDENCE.md) stays pinned at that commit. No sample outcomes were reviewed.

## Verdict

**UNRESOLVED for sample evaluation and Phase 8.6.** The fixed-fee target is suitable for conditional research. The numeric floors are operating criteria, not evidence of representativeness or power for the intended MAE comparison. Reserve any protocol amendments for a versioned, approved clarification before sample outcomes. Keep valuation unavailable.

| Review finding | Required action before evaluation |
| --- | --- |
| Outcome and unit are defensible. A transfer fee is conditional on a completed paid deal. A model without buyer context averages over the represented buyers and cannot answer a specific offer question. Known commitments can predate registration. | Define locked-in conversions, multi-player swaps, unallocated packages, fee taxonomy and the freeze date for outcome corrections. Quarantine deals without separable cash consideration. Label results as conditional deal benchmarks. |
| The 95% inventory, 70% disclosure and 80% relative retention floors are reasonable operational guardrails. Fees can remain missing non-randomly even when all pass. | Version a source-independence map and denominator definitions before inspection. Use independent eligible completions for enumeration and independently ascertained paid deals for fee coverage. Show bounds including unknown paid status. Compare retained and excluded cases with covariates observed on both, and do not infer fee distribution for undisclosed deals. |
| The error audit is measurable, but it needs an agreed materiality rubric and sampling design. At 200 independent randomly sampled rows, an exact one-sided 95% binomial upper bound passes at two material errors and fails at three. Correlations and targeted checks change the interpretation. | Specify taxonomy, tolerances, two blinded reviewers and adjudication. Keep targeted cases out of the random error-rate denominator. Report repeated-club/provider concentration and a cluster sensitivity. |
| The 98% fixture and 95% field/join rules are pipeline controls. The 900-minute cap on eligibility favors established and healthy players. Contract missingness may track age, club and price and missingness itself can leak after the fact. | Report excluded players and positional/route retention across the preregistered exposure grid. Declare eligible core fields and coverage denominators; use only pre-cutoff contract evidence and record unknown expiry without backfill. Bind the protocol's contract wording to the approved at-least-80% floor before intake. |
| The minimum sample sizes are useful calibration heuristics. They do not establish power for a clustered 10% MAE gain or enough support in a single-league season. | Seek independent upper-bound counts before procuring rows. Keep splits fixed. Use only development-period evidence to assess cluster-aware detectable effects and interval precision. Plan subgroup reporting as descriptive where uncertainty is wide. Freeze support and any expansion before test access. |
| Event time plus availability is necessary. The first public disclosure can lag negotiation and a future transaction date gives a retrospective prediction anchor. | Preserve source time zone and precision, event time, original publication/availability, revision time and extraction time. Audit stricter fixed leads such as 7 and 30 days as sensitivity. Require later prospective fixed-as-of window evaluation before making advance scouting claims. Separate publication of the fee outcome from availability of feature inputs. |

## Source and permission gaps

Sportmonks must explain which transfer fields are club-confirmed, reported, inferred or corrected, and whether an amount is guaranteed, all-in, or a converted estimate. CIES must identify observed records separately from modeled undisclosed fees and establish upstream grant authority. Independent inventory leads are the Premier League registration team and The FA Player Status team. Public Premier League transfer watches are editorial leads and require validation for finalized status, amendments, promoted clubs and out-of-window changes. FIFA aggregates cannot serve as a domestic denominator.

Obtain written sample evaluation and temporary retention permission covering exact rows/fields, authorized users, storage, duration, backups, deletion, attribution, evidence excerpts, approved joins and permissible aggregate reporting. Request separate terms for training, artifact retention and publishing named predictions and intervals, including downloads and APIs and post-expiry use. Track restrictions and grantor authority for both inputs. Keep correspondence and restricted material in an approved private location.

## Unsent outreach drafts

### Sportmonks

**To** sales@sportmonks.com · [Official contact](https://www.sportmonks.com/contact-support/)
**Subject** QuickScout Football — no-cost transfer data evaluation sample

Hello Sportmonks team,

Could you provide a no-cost sample of completed incoming Premier League transfers for 2020/21–2025/26, spanning summer and winter windows and domestic and international deals? We would like paid, free, undisclosed, loan and conversion examples, with identifiers, completion and effective/announcement dates, original currency, and any available fee evidence. Please explain how your transfer amounts are sourced, whether they distinguish guaranteed fees, add-ons and loan fees, and how you handle corrections and unknown amounts.

Could you confirm in writing that QuickScout may evaluate the sample privately and retain it temporarily, specifying the permitted period, storage, deletion and attribution terms? Please identify an independent completed-registration inventory we could access or request. If a row sample is unavailable, archive counts by season, window, route and status would help.

Separately, could you clarify whether a later agreement can cover cross-source joins, model training, model retention and publication of named fee predictions and intervals, including exports or an API?

Thank you,
QuickScout Football

### CIES Football Observatory

**To** football.observatory@cies.ch · [Official contact](https://football-observatory.com/-About-?nb=30)
**Subject** QuickScout Football — observed transfer fee research sample

Hello CIES Football Observatory team,

Could you share a no-cost sample of completed incoming Premier League transfers from 2020/21–2025/26 for a private feasibility audit, including domestic and international moves? We are interested in deal dates, player and club identifiers, original currency, and observed guaranteed fees with provenance. Could you explain how your records distinguish fixed consideration from add-ons, loan fees, undisclosed fees and modeled estimates, and summarize your coverage by season and window?

Please confirm in writing any permission for private evaluation and temporary retention, including storage, expiry and attribution conditions. Could you also recommend or provide authorized access to an independent completion inventory covering domestic registrations? If rows cannot be shared, aggregate archive counts would help.

Separately, does CIES have authority to offer a later license for joined-data training, retaining the model, and publishing named predictions and intervals in an interface, export or API?

Thank you,
QuickScout Football

### Premier League registration inventory

**Route** Premier League official contact page, general enquiry. Ask for referral to Player Registrations or data licensing. The FA's Player Status support is a second route. [Premier League](https://www.premierleague.com/en/about/faq/contact-us) · [The FA](https://www.thefa.com/football-rules-governance/policies/player-registration/registrations-information)
**Subject** Request for an authoritative completed-transfer inventory

Hello,

QuickScout Football is checking whether an independent count of finalized incoming Premier League registrations is available for 2020/21–2025/26. Could you direct us to the team that can provide a no-cost sample or aggregate counts by season, window, domestic/international route and registration type? We need to understand how the records handle cancellations, loans, conversions, out-of-window registrations and newly promoted clubs. Fee amounts and contracts are unnecessary for this comparison.

If you can share an extract, please confirm whether QuickScout may evaluate it privately, retain it temporarily and report approved aggregate coverage counts, with any retention and attribution conditions. If the league cannot share these records, a referral to the appropriate rights holder would help.

Thank you,
QuickScout Football

## Phase 8.5B sequence

1. Freeze the protocol SHA and review definitions before intake. Obtain owner approval to send outreach. Ask for archive-wide metadata and denominator counts in parallel with sample permissions. Reject or defer any proposal that requires paid enrollment.
2. While access is pending, assess official inventory documentation against the cohort and design independent source lineage checks. Reuse Phase 8.1 performance evidence to specify fixture fields, time stamps and revision behavior. Seek a performance sample only with distinct entitlement and credible label windows.
3. Use fictional fixtures to specify canonical identity matching by stable provider IDs, date of birth and effective-dated club membership. Route collisions, aliases, conflicting memberships and recycled IDs to manual review. Use fixture cases for unknown, zero and non-applicable fields, duplicate transactions, corrections, late disclosures, FX dates and loan conversions.
4. Once written rights and owner approval cover intake, store the smallest entitled sample in the approved location with a checksum, cutoff, grant ID and deletion date. Run the versioned coverage funnel and missingness audit by season, window, route and role. Write a permitted aggregate report and record the next unresolved gate. Keep the preregistered thresholds fixed after outcome inspection.
