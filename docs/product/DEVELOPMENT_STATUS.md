# QuickScout V5 development status

December 4, 2026. PR #17 integrated into GitHub main at `d84cb742e1b86b9c81efc07ee4d79db45d381324` after CI run 47408597750 passed on the deployment safeguard commit. The production alias stayed on deployment `dpl_7VawDj9q8pjZXMVAhe7qKG13G97e`. PR #18 uses the new integration baseline and awaits independent review and separate merge approval. The [recovery record](V5_BASELINE_RECOVERY.md) pins the GitHub baseline and verification evidence. The [master plan](QUICKSCOUT_V5_MASTER_PLAN.md) is the source of scope and order for V5.

## Verified baseline

| Area | Available on GitHub main | V5 work required |
| --- | --- | --- |
| Player data | API-Football ingest and seed fallback. Wyscout 2017/18 research covers 2,571 player-season profiles. The frozen web release exposes 152 profiles. | Provider and rights evaluation, two recent-season snapshots, explicit provider/competition/season identity and coverage. |
| Statistics | Reproducible Wyscout pipeline, reference percentiles and similarity-method sensitivity. Versioned public artifact with raw measurements and contributions. | Phase 8.2A reproduces 2,571 research-only profiles with versioned definitions, position-specific percentiles and explicit evidence gaps. |
| Similarity and comparison | Seed/Supabase recommender accepts a selected target. Historical Explorer supports two released profiles and preserves its filters. Frozen rankings and contributions use Salah as the target. | Phase 8.2A supports arbitrary eligible historical forwards and midfielders with three validated distances and feature contributions. Product exposure requires separate review. |
| Charts and navigation | Historical radar, distributions and custom XY scatter, player inspector, Data Lab and shared workspace navigation. Synthetic V3 is separately labeled. | Add guided presets, accessible dense-chart interactions and a clear brief entry. |
| Scout workflow | Recommendation history/replay, CSV, browser shortlist patterns and synthetic scoring evidence. | Bring brief, fit, confidence, evidence, notes and video questions together in a shareable shortlist. |
| Financial evidence | Synthetic scenario with illustrative values. Separate offline transaction feasibility work exists on local main. | Verify real completed fees, time-safe features and rights before any model, budget constraint or value map. |
| Operations | CI, Playwright, dbt and ingestion safeguards are available. | Hosted data completeness and analytics operations remain subject to the separate production gates. |

## Open gates

1. **Review** the synchronized Phase 8.3B draft before merge. Phases 8.0 through 8.3A are integrated. GitHub main is the integration baseline. Production releases require separate owner authorization.
2. **Performance data** feasibility is documented. Historical open data was sampled. Modern Premier League feed completeness and publication rights still require an entitled sample and written scope. API-Football Pro is the conditional first pilot tier.
3. **Transfer fees** were evaluated in parallel. No licensed training population, verified fee semantics or prediction publication rights are established. V5 scouting can proceed with valuation unavailable.
4. **Recruitment outcomes** need independent testing. Existing test results establish software behavior and reproducible statistics. The first evaluation will measure unassisted brief-to-shortlist completion and shortlist relevance.

Local-only commitments and untracked research remain in the original checkout. The audit carries forward public baseline artifacts, documentation and sanitized screenshots. Provider purchases, training and deployment remain separate from the Phase 8.3B review.

[Phase 8.1 provider comparison, empirical findings and purchase gates](../data/V5_PROVIDER_FEASIBILITY.md).

[Phase 8.2A statistical foundation, Python/TypeScript parity and performance evidence](../data/V5_STATISTICAL_FOUNDATION.md).

Phase 8.2A review corrections add exposure, weight and reference-size sensitivity evidence and reject truncated parity evidence. The historical study supports a provisional 75-observation percentile reference with at least 95% coverage. Shortlist membership can shift under weight perturbation even when overall ranks agree. Broader publication, tactical-role interpretation and recruitment effectiveness remain separate review gates.

Phase 8.2B integrated PR #16 around the approved analytics-first hybrid. Overview and light theme are the defaults. Both standalone analytics and integrated recruitment passed internal desktop and mobile Chromium inspection on the public 152-player historical release. Prior concept evidence is retained. The approved Football-native Analytics direction guides Phase 8.3. [Workflow, screenshots and evaluation](V5_RECRUITMENT_WORKFLOW.md)

The final Phase 8.2B review establishes Football-native Analytics, makes Similarity candidate filters explicit and resettable, and adds tick labels to the shared scatter. The Phase 8.3 sequence separates essential production work from optional visual enhancements. [Production implementation plan](V5_PHASE_8_3_PLAN.md)

Phase 8.3A makes Overview the root screen, adds the scoped Cobalt light shell and carries historical measurement state between routes. The verified public release supplies all observations. Phase 8.3B covers visual refinements, multi-metric Explorer, richer player profiles and comparison. [Implementation and validation](V5_PHASE_8_3A_OVERVIEW.md)

Phase 8.3B adds the multi-metric Explorer, contextual Quick Inspector, hybrid profile and five-player comparison in the approved Football-native Analytics design. [Player Analytics implementation, state contract and evidence](V5_PHASE_8_3B_PLAYER_ANALYTICS.md).


December 7, 2026. Phase 8.3C.2A integrated through PR #20 at `44a83451965598fb04c8827e7908373063e4627a` with passing main CI [47854943138](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/47854943138). Phase 8.3C.2B adds Similarity Discovery for the 151 complete profiles from the existing frozen public cohort. Candidate filters preserve overall ranks and published percentile evidence. Focused comparison keeps the saved selection and baseline available for restoration. The frozen Salah research workflow remains separate. The Discovery implementation awaits independent integration review. [Validation protocol and publication evidence](../data/V5_PUBLIC_SIMILARITY_VALIDATION.md) · [Desktop and mobile evidence](V5_SIMILARITY_DISCOVERY.md)

December 7, 2026. Phase 8.3C closed with PR #21 at `790953ebffcda923effa1e1caedde8901da93413` and passing main CI [47859548811](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/47859548811). The production alias remained on `dpl_7VawDj9q8pjZXMVAhe7qKG13G97e`. Phase 8.3D.1 delivers the state-ownership audit, cross-route journeys, and scoped handoff fixes for independent integration review. [Cross-route acceptance](V5_CROSS_ROUTE_ACCEPTANCE.md)

December 7, 2026. Phase 8.3D.1 integrated through PR #22 at `d4f4210231fe4792e7e84352fe7c7ebc14869f79` with passing [post-merge CI](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/47863737867). Phase 8.3D.2 adds responsive Similarity evidence, scatter keyboard and touch interaction, and chart alternatives. PR #23 integrated at `601626eebc9abcb5133a8bbf4b47a457fd1373c0` after independent review. Manual assistive-technology checks remain pending. Phase 8.3D.3 records [performance and release evidence](V5_RELEASE_READINESS.md). [Responsive evidence and manual validation](V5_RESPONSIVE_ACCESSIBILITY.md)
