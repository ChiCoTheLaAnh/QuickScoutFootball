# V5 Phase 8.5C.3 research intake and integration handoff

**Status.** WSL is first for event-method validation. SkillCorner remains an independent descriptive tracking study. Both studies are retrospective and real-data intake is **UNRESOLVED** pending owner approval of exact files and uses. Valuation remains unavailable. [Pinned catalogue and rights evidence](V5_OPEN_PERFORMANCE_SOURCES.md)

## Integration checklist

The reviewed integration base is `e62125581883d505ae51ca050609a67a30665e15`. The following exact-head PR workflows passed before the catalogue correction. The corrected D1 head requires a new review and its own CI result.

| PR | Reviewed head and base | Evidence and remaining gate |
| --- | --- | --- |
| [#27](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/pull/27) | `f36d351` on main | [CI passed](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/49140181021). Conditional GO for synthetic protocol integration. |
| [#28](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/pull/28) | `03b14c3` on `f36d351` | [CI passed](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/49142667348). Conditional GO for the offline runner after retargeting. The deadline depends on adapter cooperation and its API paging envelope is fictional. |
| [#29](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/pull/29) | `bef87e1` on `03b14c3` | [CI passed](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/49142673833). Conditional GO for fictional normalization after retargeting. Real use requires independent participation evidence and file-level vintage. |
| [#30](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/pull/30) | Original `9d235fa` on main | [Original CI passed](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/49142681707). This update corrects both catalogues. Review and verify its new head before integration. |

After explicit merge authorization, merge #27 into main. Retarget #28 to main and verify that its diff contains only B1 before running fresh CI and integrating it. Repeat with #29 for B2. Prefer merge commits where branch rules allow. If squash or rebase is required, replay only the child commits onto the integrated parent and review the resulting head again. Keep parent branches until child retargets are verified. Integrate #30 last. Preserve all branch opt-outs and roadmap entries during conflict resolution. A changed base requires fresh CI and any changed head requires fresh independent review and exact-head CI. Check post-merge main CI before advancing.

Check Vercel Git opt-outs on main and each research branch and confirm zero deployments for the research branches. Require the production alias to remain on `dpl_7VawDj9q8pjZXMVAhe7qKG13G97e`. Verify SHA-256 for the frozen Salah release (`08859017c024dd07261808506f801d704e63810b6d92bc7ba677cde5ea30a254`) and synthetic V3 (`d0a279644b5a7026a693360ae9507b41b49d0a18f5a2db42af168f8ebc610d46`).

## D · WSL first

Approve the pinned publisher revision, competition 37 and season 281 only. Initial file classes are the match index and event and lineup JSON for 12 fixtures. Select the fixtures from early and late matchweeks and multiple club tiers, with substitutions and dismissals included when the independent metadata identifies them. Acquire remaining files only after the initial rights and QA review confirms the full-season scope. Use a private ignored cache with file hashes, revision, source availability, retrieval time, permitted uses and retention. Two replays must reproduce normalized tables and aggregate report checksums.

Reconcile all 132 expected fixtures and match/event/lineup keys. Recover starting XI, substitution, dismissal, Player Off/On and half-end intervals. Validate event attribution against those intervals and an independent match reference. Use one regulation clock with each half capped at 45 minutes for both counts and exposure. Report elapsed-time sensitivity. Preserve explicit zero, missing, inapplicable and quarantined states. Record actual participating player counts and namespace player, fixture and club IDs.

Build provider-specific counts and per-90 for non-penalty goals, shots, shot xG, linked shot assists, pressures and interceptions when capture passes. Enable open-play pooled pass completion only with a valid paired numerator and denominator. Preserve WSL-only season and role cohorts. Require every expected final accounted for, zero accepted duplicate or unresolved identities, 98% participation coverage and 95% reliable exposure and applicable field coverage per supported role. Freeze 1,200 regulation minutes, 900/1,500 sensitivity, 80% position-known minutes and 60% position dominance. Require 30 eligible nonmissing profiles for percentiles and p95 percentile shift at most 10 points. For similarity require 40 complete profiles, 95% complete-case coverage, median top-five and top-ten overlap at least 80%, median Spearman at least 0.90, and target top-five overlap at least 60% in each prespecified scenario. Test matchweek-block resampling and ±20% category weights. Report descriptive profiles where ranks fail. Independent scout review is a separate gate.

## C · SkillCorner independently

Approve only the pinned 2024/25 edition and confirmed file types after checking repository license scope against each selected file. Inventory the 20 listed matches and reconcile their actual tracking, metadata, dynamic-event and phase files. The initial sample is the earliest two catalogue matches with complete approved inputs. Record distinct players, dated affiliations, match denominators and the aggregate selection filter separately. Verify aggregate grain as player/team/position group/competition edition. Preserve publisher credit and applicable notices.

Use 10 Hz pitch-centered meter coordinates, period boundaries, timestamp-based exposure, attack direction and detected/extrapolated flags. Exclude intervals longer than 0.2 seconds from distance estimates and document smoothing for raw speed. Require 95% usable intervals for each included player-match metric and 95% matched phase exposure for possession-normalized metrics, with no unresolved identity conflicts. Contrast detected-only and extrapolation-inclusive results over matched participants. Use valid tracked minutes for movement density, valid in-possession minutes for run frequency and eligible runs for reception fractions. Use PSV99 as the documented peak statistic. Keep aggregate comparisons descriptive with at least five publisher-eligible matches per player and 30 eligible players per claimed group. Do not extrapolate the tracking sample to a full season or interpret vendor labels as tactical intent.

## Approval and work packages

- **D1 / D2** take an estimated 2–3 engineering days each. D1 delivers the approved WSL intake, 12-fixture audit and minutes reconstruction. D2 delivers the full-season descriptive and cohort validation after the audit passes.
- **C1 / C2** take an estimated 2–3 and 2–4 engineering days. C1 delivers the file inventory and private tracking pilot. C2 expands only to cleared files and reports visibility sensitivity and aggregate selection.
- Use pinned archive files, private manifests and source-specific adapters. Reuse checksums, identity and statistical methods. Leave API paging, hosted ingestion, scheduling and model training outside these archival pilots.
- After intake permission, record the owner-approved purpose, exact file list, storage/expiry, attribution and allowed outputs in the source manifest. NO-GO for a denied use, recurring EPL coverage from these archives, and pooled rankings across unsupported populations. Public named outputs remain separately gated.
