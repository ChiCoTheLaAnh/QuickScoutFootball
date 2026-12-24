# Project Roadmap

## V5 release candidate

- [x] Freeze V5 at the existing historical analytics and recruitment workflow.
- [x] Package the product workflow, methodology, historical case study and demo for portfolio review.
- [ ] Complete exact-head CI review, physical-device and assistive-technology checks, and independent scout evaluation. Record the owner's release decision.
- [ ] Promote an approved build only with explicit owner authorization.

Future versions may revisit StatsBomb WSL acquisition and registration, SkillCorner tracking, modern Premier League acquisition, other providers or datasets, additional models, transfer valuation and recruitment grades. Each remains deferred. Preserve existing infrastructure, synthetic fixtures and research documents. Earlier project milestones below are retained as history.

[Release evidence](docs/product/V5_FINAL_RELEASE.md)

---

## Historical recruitment workspace

- [x] Add a shared dark workspace, player-to-player comparisons, a searchable Player Explorer, and scatter plots and distributions for the released Wyscout cohort. [Study coverage and interpretation](docs/analytics/WYSCOUT_DASHBOARD.md)

# Phase 1 — Setup

- [x] Initialize repository
- [x] Configure TypeScript and Next.js App Router
- [x] Setup ESLint (Next.js 16 / ESLint CLI flat config)
- [x] Setup Vitest (`npm test`)
- [x] Create Supabase schema (`supabase/schema.sql`)
- [x] Add seed players dataset (`src/data/seedPlayers.ts`)
- [x] Add `.env.example` and README setup docs

---

# Phase 2 — MVP

## High Priority

- [x] Implement scoring and recommendation modes (`like_for_like`, `cheaper`, `young_upside`)
- [x] Connect home UI to `POST /api/recommend`
- [x] Player search API and autocomplete
- [x] Recommendation run persistence (Supabase or in-memory fallback)
- [x] Request payload validation with unit tests
- [x] Fix production build and lint pipeline
- [x] Deploy MVP to Vercel and smoke-test core flow (`npm run smoke:local` or `BASE_URL=... npm run smoke` after `vercel --prod`)
- [x] Verify Supabase-backed runs in hosted environment (optional; `npm run smoke:supabase` on Supabase-backed deploy)

## Medium Priority

- [x] Expand unit tests (candidate filtering via `recommendCandidates.ts`)
- [x] Add route-level integration tests for `/api/recommend` and `/api/players/search`
- [x] Improve API error responses and client-side error mapping
- [x] Document Vercel env vars and cron secret strategy (see README Deploy to Vercel)

## Low Priority

- [x] UI polish (empty states, table responsiveness)
- [x] README diagram or quick-start for scouts (non-technical users)

## Explicitly Out Of Scope (Phase 2)

- [ ] Authentication
- [ ] Provider ingestion (API-Football / Footio)
- [ ] Cron refresh implementation
- [ ] Multi-provider reconciliation

---

# Phase 3 — Production Readiness

## Planned

- [x] E2E tests (Playwright or Next experimental test runner)
- [x] CI pipeline: lint + test + build on pull requests
- [x] Monitoring and logging (recommendation run failures, API errors)
- [x] Rate limiting on public API routes
- [x] Secure cron endpoint (`CRON_SECRET` or Vercel cron auth)
- [x] Performance review (search debounce, recommend payload size)
- [x] Manual post-deploy smoke workflow for production validation

---

# Product Phase 4 — Scout Workflow UX

## High Priority

- [x] Add recommendation run history view using existing `GET /api/recommendation-runs`
- [x] Add recommendation run detail view using existing `GET /api/recommendation-runs/[runKey]`
- [x] Add CSV export for current results and saved run results

## Medium Priority

- [x] Add candidate comparison/shortlist UX without auth
- [x] Add smoke or E2E coverage for history and export

## Explicitly Out Of Scope Unless Requested

- [ ] Authentication and user accounts
- [ ] Multi-provider conflict resolution
- [ ] Schema-heavy watchlists or saved-team planning

---

# Product Phase 5 — Scouting BI

## P1

- [x] Add a fixture-backed recruitment decision brief with supplied rankings and side-by-side candidate comparisons.
- [ ] Validate a shareable Local benchmark artifact and reconcile its ranks before publishing retrospective player profiles.

- [x] Create a decision-ready Excel dashboard from QuickScout seed data with a ranked candidate table, a score chart, and two scouting insights
- [x] Keep the workbook snapshot aligned with the existing scoring engine and preserve API/schema contracts

---

# Data Pipeline Phases (README)

Aligned with [README.md](README.md) provider integration plan.

## Phase 1 — Seed baseline

- [x] Seed canonical players and season stats
- [x] Ranking/recommendation logic against stable schema
- [x] Keep Supabase seed data in parity with local seed fallback

## Phase 2 — Single provider sync

- [x] Choose first provider (API-Football)
- [x] Implement fetch + transform in `src/lib/provider/`
- [x] Upsert players and stats into Supabase
- [x] Add manual API-Football sync command
- [x] Keep API contracts unchanged for UI and `/api/recommend`
- [x] Validate API-Football sync against hosted Supabase with real credentials

## Phase 3 — Multi-provider enrichment

- [ ] Advanced metrics and scouting events
- [ ] Source precedence and conflict resolution

## Phase 4 — Automated refresh

- [x] Implement `GET /api/cron/refresh` ingestion job
- [x] Wire Vercel cron (`vercel.json`) with monitoring
- [x] Alert on failed ingestion / stale data
- [x] Validate the earlier single-target scheduled production cron run after deploy

## Phase 5 — Expanded API-Football coverage

- [x] Support multiple configured API-Football player URLs
- [x] Follow API-Football pagination with a per-target page cap
- [x] De-dupe provider players before transform/upsert
- [x] Add coverage metadata to provider sync summaries
- [x] Keep downstream app and recommendation API contracts unchanged

## Final milestone — Big Five season 2024 production proof

- [x] Restrict ingestion to exact Big Five league/season blocks before aggregation
- [x] Preserve canonical identity by provider source and provider player ID across ingestion, search, selection, and ranking
- [x] Aggregate multi-team facts and pass accuracy with pass-total/minutes weighting
- [x] Add actual-page quota probes, 20% gates, fail-closed headers/cap, pacing, and bounded retries
- [x] Add service-role-only persisted sync claims, duplicate suppression, deterministic cron rotation, and persisted health
- [x] Scale Supabase reads and writes with cursor/chunk pagination and bounded batch/concurrency sizes
- [x] Add canary/full audit, checksum, smoke, E2E, and 3+50 performance acceptance tooling
- [x] Generate and apply the additive `provider_sync_runs` migration
- [x] Add free staged per-target quota accounting, 6200ms pacing, cap 60, and the 285-second cron deadline
- [x] Add conservative later-page quota ledger and atomic provider-season global lock
- [ ] Deploy the canary release and configure all five production targets
- [ ] Complete canary, probe, two full backfills, two dbt builds, hosted audits, and production performance evidence
- [ ] Validate one scheduled cron plus same-day duplicate skip, then remove the cron schedule and performance secret
- [ ] Record final production evidence and close the historical rollout

---

# Analytics Pipeline

## Phase 2 — Hosted analytics operations

- [x] Add a gated daily GitHub Actions dbt build, a per-attempt run ledger, quality checks, manual missed-day backfill, and GitHub Issue monitoring
- [x] Add a scouting dashboard with metric definitions, accepted-build status, and a short decision case study
- [x] Allow legitimate source changes in the local Airflow idempotency check
- [ ] Apply the ledger migration and run one manual analytics workflow against hosted Supabase; independently reconcile counts and dashboard status
- [ ] Set `ANALYTICS_SCHEDULE_ENABLED=true` after hosted proof and observe one scheduled build and health check

## Phase 0 — dbt Analytics Foundation

- [x] Keep `public.players` and `public.player_season_stats` as unchanged application-owned sources
- [x] Add dbt Core/Postgres configuration with environment-based credentials
- [x] Add staging views with normalized player and competition identities
- [x] Add `dim_player`, `dim_team`, `dim_league`, and `fact_player_season`
- [x] Share deterministic key and team fallback macros across dimensions and fact
- [x] Add grain, metric, row-count, foreign-key, and exact-schema tests
- [x] Add canonical `player_season_id` while preserving `fact_player_season_key` compatibility
- [x] Run `dbt debug`, 6 models, 76 tests, key-alias validation, and docs generation in GitHub Actions (`82/82` passed on 2026-08-10)
- [x] Add a recruiter-facing dbt lineage snapshot and fact grain/data-quality summary to README
- [x] Document local operation and the current-team fallback limitation
- [x] Validate `dbt debug` and two consecutive `dbt build` runs against hosted Supabase (`80/80` passed in both builds on 2026-08-07)

## Phase 1 — Airflow Orchestration

- [x] Add a local Airflow 3.3.1/Python 3.11 TaskFlow environment with separate Airflow metadata and QuickScout PostgreSQL 16 databases
- [x] Add the six-task daily `quickscout_analytics` DAG with explicit dependencies, structured logging, and two retries per task
- [x] Run `dbt build` and `dbt test` successfully through the DAG against the local SQL fixture
- [x] Prove one intentional task failure recovers on retry and preserves downstream execution
- [x] Prove a second run on the same PostgreSQL volume preserves fact row count/checksum with zero duplicate keys
- [x] Record the DAG, successful run, retry recovery, and sanitized logs in README and `docs/airflow/`

---

# Future Ideas

- Scout watchlists and saved comparisons
- Export recommendations (CSV / PDF)
- Team-level squad planning view
- Confidence tuning per league or position
- Analytics dashboard for recommendation run history

- [Scouting Validation V1 feasibility decision](docs/analytics/SCOUTING_VALIDATION_V1.md) — real-data availability for the Salah recruitment evaluation.

## QuickScout V5 — Modern recruitment data

- [x] Phase 8.0 foundation audit merged. [Baseline and evidence](docs/product/V5_BASELINE_RECOVERY.md)
- [x] Phase 8.1 feasibility report merged. [Provider feasibility and sample evidence](docs/data/V5_PROVIDER_FEASIBILITY.md)
- [x] Phase 8.2A historical statistical foundation validated and merged after review. [Schema, reproducibility and benchmarks](docs/data/V5_STATISTICAL_FOUNDATION.md)
- [x] Phase 8.2B analytics-first cobalt concept and integrated recruitment workflow merged after independent review. [Prototype inspection](docs/product/V5_RECRUITMENT_WORKFLOW.md)
- [ ] Review the Phase 8.2B concepts independently before implementing the product workflow. Assess publication rights before expanding named-player surfaces.
- [ ] Validate an entitled modern performance sample and written rights before a provider purchase or integration. Keep valuation gated on verified, licensed fee labels and point-in-time features.
- [ ] Later phases require their own approval. Valuation implementation depends on the Phase 8.1 evidence and rights gates. [Master plan](docs/product/QUICKSCOUT_V5_MASTER_PLAN.md)

- [x] Phase 8.3A production shell and Overview implemented for independent review. [Validation and boundaries](docs/product/V5_PHASE_8_3A_OVERVIEW.md)
- [x] Phase 8.3A review corrections for candidate filtering, filter transparency and analytical state regression coverage.
- [x] Phase 8.3B Player Analytics implemented for independent review · multi-metric Explorer, Quick Inspector, hybrid profile and five-player comparison. [State and evidence](docs/product/V5_PHASE_8_3B_PLAYER_ANALYTICS.md)
- [x] Phase 8.3C.1 Data Lab · integrated in PR #19 with passing post-merge CI.
- [x] Phase 8.3C.2A Similarity Validation · integrated in PR #20 with passing post-merge CI. [Validation report](docs/data/V5_PUBLIC_SIMILARITY_VALIDATION.md)
- [x] Phase 8.3C.2B Arbitrary-target Similarity Discovery · integrated in PR #21 with passing post-merge CI.
- [ ] Phase 8.3D Integration and Quality · cross-route, responsive, accessibility and release validation.
  - [x] 8.3D.1 cross-route acceptance integrated in PR #22 with passing post-merge CI. [State ownership and journeys](docs/product/V5_CROSS_ROUTE_ACCEPTANCE.md)
  - [x] 8.3D.2 responsive evidence, accessible scatter and shared UX reviewed and integrated through PR #23. Manual checks are pending. [Evidence and manual validation](docs/product/V5_RESPONSIVE_ACCESSIBILITY.md)
  - [x] 8.3D.3 measured performance and release readiness engineering integrated in PR #24. [Baseline and acceptance gates](docs/product/V5_RELEASE_READINESS.md)

- [ ] Historical Analytics owner acceptance, independent scout evidence and separate release authorization. [Owner acceptance runbook](docs/product/V5_OWNER_ACCEPTANCE.md)
- [ ] Phase 8.4 review and scout acceptance for the historical recruitment brief, candidate discovery and working shortlist. Implementation uses the existing published cohort. [V5 master plan](docs/product/QUICKSCOUT_V5_MASTER_PLAN.md)

- [x] Phase 8.5C1 modern performance protocol and synthetic contract recorded. [Protocol](docs/data/V5_MODERN_PERFORMANCE_PROTOCOL.md)
- [ ] Phase 8.5C2 review C1, prepare local acquisition tooling and resolve entitlement before real sample intake.
- [ ] Phase 8.5C3–C5 validate analytical facts and modern cohorts, then review each release surface.

- [x] Phase 8.5C.2B offline acquisition, replay, normalization and synthetic QA implemented for review. [Local commands](research/modern-performance/ACQUISITION.md)

- [x] Phase 8.5C.2D publisher and license evidence recorded. [Open performance sources](docs/data/V5_OPEN_PERFORMANCE_SOURCES.md)
- [ ] Resolve scope-specific entitlement and coverage before any real modern performance intake.

- [x] Consolidate V5 navigation around five analytics tabs, simplify page copy and add tests for menu dismissal on narrow screens.
