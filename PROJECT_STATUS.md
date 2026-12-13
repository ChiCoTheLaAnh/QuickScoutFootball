# Project Status

## V5 final product sprint

V5 is frozen around the public 2017/18 historical workbench and its browser-session recruitment brief. The existing provider, analytics operations, acquisition experiments and synthetic workspaces remain available as separately documented project work. See the [release candidate evidence](docs/product/V5_FINAL_RELEASE.md) for current verification and outstanding acceptance gates. The production release requires explicit owner authorization. Earlier milestone records follow.

## V5 Phase 8.3D.3

Phase 8.3C integrated through PRs #19–21 with passing post-merge CI. Phase 8.3D.1 cross-route acceptance is integrated through PR #22. Phase 8.3D.2 was independently reviewed and integrated through PR #23 at `601626eebc9abcb5133a8bbf4b47a457fd1373c0`. Phase 8.3D.3 integrated in PR #24 at `02c537e` with both post-merge CI jobs passing. Manual accessibility and scout evaluation are pending. [Release-readiness record](docs/product/V5_RELEASE_READINESS.md) Production deployment requires separate authorization.

## V5 Phase 8.4 historical recruitment briefs

The feature branch implements a browser-session brief, historical candidate discovery, existing profile and comparison handoffs, and a working shortlist for video review. Independent review and scout validation are pending. Modern data and valuation retain their separate gates.

## QuickScout V5

Phase 8.2B is merged. Phase 8.3A introduces the light-first historical Overview at the root and shared analytical navigation. The legacy provider/seed recommender is available at `/recommender`. The historical Analytics workspace now includes Explorer, Profile, Comparison, Data Lab and arbitrary-target Similarity Discovery. The historical Big Five operational work below retains its own gates. [Development status](docs/product/DEVELOPMENT_STATUS.md)

## Current Phase

**Final Big Five season 2024 production-proof rollout in progress; Analytics Phase 2 operations implementation awaits hosted validation**

Data pipeline context (see [README.md](README.md)): the identity-safe, quota-gated Big Five implementation is deployed cron-off. The additive global-lock migration has been applied and verified on hosted Supabase; staged backfill evidence is still pending.

## Objective Of Current Phase

Finish the project with defensible production data volume while avoiding identity corruption and unnecessary provider quota use.

Focus on:

- Exact Big Five league/season filtering and provider-pair identity
- Safe quota probes and two-run backfill gates
- Durable duplicate/concurrency protection for cron validation
- Hosted canary, two idempotent backfills, dbt, audit, smoke/E2E, and 50-iteration performance proof
- Removing the historical cron after one scheduled validation
- Decision-ready BI snapshots that reuse the existing scoring engine

Avoid:

- Premature optimization
- Large refactors
- Overengineering
- Unnecessary abstractions
- Auth, accounts, and schema-heavy watchlists unless explicitly requested
- Multi-provider reconciliation before scout workflow UX is useful

---

# Current State

## Completed

- Next.js 16 App Router project initialized (TypeScript, React 19, Tailwind)
- Supabase schema and seed SQL (`supabase/schema.sql`, `supabase/seed.sql`)
- Seed player dataset (`src/data/seedPlayers.ts`) with per-90-ready stats
- Core scoring engine (`src/lib/scoring.ts`) and request validation (`src/lib/recommendationRequest.ts`)
- API routes: players list/search/detail, recommend, recommendation-runs, recommendations
- Home UI: autocomplete search, recommendation form, results table with score breakdown
- Seed fallback when Supabase env vars are unset; in-memory recommendation runs in seed-only mode
- ESLint (flat config), Vitest unit tests, and route integration tests (seed mode)
- Deployment docs, smoke scripts (`npm run smoke`, `npm run smoke:local`, `npm run smoke:supabase`)
- `npm run lint`, `npm run build`, and `npm test` passing
- API-Football provider fetch, transform, and Supabase upsert foundation; Footio remains a later candidate stub
- Manual API-Football sync command (`npm run sync:api-football`)
- Cron-based API-Football refresh route (`/api/cron/refresh`)
- Documentation: [README.md](README.md), [AGENTS.md](AGENTS.md)
- Hosted Supabase-backed recommendation runs verified
- API error responses include stable machine-readable codes while preserving `error` strings
- Results UI includes distinct empty states and mobile-friendly recommendation cards
- GitHub Actions CI workflow runs lint, tests, and build on pull requests and pushes to `main`
- Manual GitHub Actions production smoke workflow validates deployed core flow and optional cron health
- Supabase seed data is aligned with local seed fallback players and season stats
- Playwright E2E coverage verifies the core search-to-recommendation browser flow
- Structured server logs cover recommendation/search/cron events and Supabase persistence fallback
- Public recommend/search routes have best-effort in-memory rate limits
- Cron refresh uses Vercel-style `Authorization: Bearer <CRON_SECRET>` auth
- Search/recommendation routes include performance metadata, and `npm run perf:review` measures endpoint latency and payload size
- README includes a quick start for scouts
- Hosted API-Football sync validated against Supabase (`fetched: 20`, `transformed: 20`, `playersUpserted: 20`, `statsUpserted: 20`, `skipped: 0`)
- The earlier single-target API-Football cron refresh called the validated sync path and logged refresh summaries/failures
- Persisted refresh health tracks the latest run plus the latest success/failure, stale status, and emits alert-ready structured logs plus an authenticated health endpoint
- Earlier single-target production cron validation completed before this final milestone (`GET /api/cron/refresh` 200, followed by cron health smoke validation)
- Recommendation history UI uses existing persisted recommendation runs
- Recommendation run detail/replay view uses saved request and response payloads
- CSV export is available for current results and saved run results
- Playwright E2E covers the core recommendation flow plus history/detail/export and shortlist export
- Browser-only shortlist/comparison UX works without auth or database migrations
- API-Football sync supports multiple configured player URLs, pagination with a page cap, de-dupe, and coverage metadata
- Analytics Phase 0 validated against hosted Supabase on 2026-08-07: `dbt debug` passed; two consecutive builds each passed 6 models and 74 tests (`80/80`); 2 staging views and 4 mart tables preserve all 40 season-stat rows
- Analytics Definition of Done closed in GitHub Actions on 2026-08-10: PostgreSQL 16 fixture, `dbt debug`, 6 models and 76 tests (`82/82`), exact `player_season_id` compatibility check, docs generation, and the four-file `dbt-docs` artifact all passed
- Analytics Phase 1 local orchestration proof completed on 2026-08-31 UTC: Airflow 3.3.1 ran the six-task `quickscout_analytics` DAG; `dbt build` passed 82/82 and the explicit `dbt test` passed 76/76; an intentional first-attempt failure recovered on retry
- A second Airflow run on the same PostgreSQL volume preserved 20 fact rows and checksum `99f8391f2323b5bd41a890804fba1de5` with zero duplicate keys; screenshots and sanitized logs are recorded in `docs/airflow/`
- Big Five ingestion filters every statistics block by exact league ID and season before multi-team aggregation
- Canonical identity, target lookup/exclusion, and ranking tie-breaks use provider source plus provider player ID; legacy same-name ambiguity returns `409`
- API-Football page-1 probes use actual page totals, complete fail-closed quota headers, 20% safety gates, cap 60, 6200ms pacing, and bounded retries; later missing headers use a monotonic conservative ledger
- Provider writes are batched at 250 players and 500 facts; app reads use 500-row player cursors and 100-ID stat chunks with concurrency four
- Persisted `provider_sync_runs` claims protect the global `apiFootball:2024` quota scope across manual and cron runs; lock losers make zero provider calls and health reads persisted state
- Current merged tree passes 138 unit/integration tests (2 environment-gated skips), typecheck, lint, production build, exact-identity E2E, production-mode smoke, and 3+50 endpoint benchmarks
- Hosted `provider_sync_runs`, hardening, and provider-season global-lock migrations are applied; table access is limited to service-role reads/writes and claim/finalize RPC execution
- Free staged provider guardrails are implemented locally: 60-page cap, probe-inclusive per-target gates, 6200ms request-start pacing, remaining-page quota checks, and a 285-second cron deadline
- Conservative-ledger release `d87972a` is deployed as `dpl_FsvqBembHCz41KvWcAfWJSwgBw9f`; production smoke passed, Vercel cron list is empty, and all required production env names/scopes remain present
- Excel scouting dashboard for the Mohamed Salah replacement scenario includes a ranked RW/LW shortlist, a fit-score chart, and two decision insights

## In Progress

- Run two local staged passes across daily quota windows, followed by two dbt builds and production acceptance
- Capture one scheduled cron/duplicate/health proof, then remove the schedule and temporary performance secret
- Apply the analytics run-ledger migration, validate one manual hosted dbt workflow, then enable and observe the gated daily schedule

## Not Started (This Phase Or Later)

- Authentication
- Multi-provider enrichment and conflict resolution
- Additional CI/CD hardening after production smoke observations

## Blockers

- None critical for local MVP development
- None for Data Phase 2 or automated refresh validation
- Free staged rollout is approved: cap 60, 6200ms request start pacing, one target per daily quota gate, and two passes over four or more quota windows each
- Cron remains disabled until the final Bundesliga `78` proof; production provider/database secrets must be preserved through that proof
- Two earlier Pass 1 Day 1 attempts failed closed when API-Football omitted later-page quota headers; they made no hosted player/fact writes
- The 2026-08-10 retry passed its page-1 probe but API-Football rejected page 4 because Free plans permit a maximum Page value of 3. The run finalized as failed, released the global lock, and made zero player/fact writes
- League-level Free staged rollout is now externally blocked regardless of quota-window reset. Do not retry or redesign requests (for example, team-scoped partitioning) without explicit approval
- The connected hosted Supabase project reported `INACTIVE` on 2026-09-29; hosted analytics validation is pending restoration and working GitHub Actions Postgres secrets

---

# Definition Of Done (Current Phase)

The phase is complete when:

- [x] Main user flow works end-to-end: search target player → submit filters → view top recommendations with explanations
- [x] App deploys successfully to Vercel with seed or Supabase-backed data (see README; verify with `npm run smoke` / `npm run smoke:local`)
- [x] No critical runtime errors in local `npm run dev` for the core flow
- [x] Basic loading and error states on the recommender UI
- [x] README setup instructions are accurate
- [x] `npm run lint`, `npm run build`, and `npm test` pass
- [x] Optional: Supabase-backed recommendation runs verified in a hosted environment

---

# Next Phase

**Final milestone — Big Five production proof**

Planned focus:

- Complete the locked rollout and then stop feature development
- Preserve the completed Product Phase 5 Scouting BI P1 snapshot; gather scout feedback before expanding into live or reusable analytics

**Data Phase 4 — Automated refresh** (see [README.md](README.md))

- Validate exactly one historical cron delivery and duplicate skip, then remove its schedule

**Data Phase 5 — Expanded provider coverage** (see [README.md](README.md))

- Backfill and audit all five Big Five league IDs for API-Football season 2024

**Analytics Phase 0 — complete** (see [README.md](README.md))

- Hosted validation, canonical player-season identity, CI validation, generated docs, lineage documentation, and measured resume metrics are complete; no additional analytics features are in Phase 0 scope

**Analytics Phase 1 — local orchestration proof complete** (see [README.md](README.md))

- Airflow TaskFlow scheduling, dependencies, retries, logging, dbt execution, retry recovery, and fixture-backed idempotency evidence are complete; this local Compose environment does not change the Final Big Five production priority

---

# Important Constraints

- Prefer simple solutions
- Keep file structure clean (`app/`, `src/lib/`, `src/data/`)
- Do not rewrite working systems unnecessarily
- Minimize dependencies
- Keep commits small and isolated
- Seed-data-first: do not change downstream API shapes when adding ingestion
