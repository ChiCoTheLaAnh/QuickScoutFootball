# Agent Instructions

## Before Starting

Always read:

1. [PROJECT_STATUS.md](PROJECT_STATUS.md)
2. [ROADMAP.md](ROADMAP.md)
3. [README.md](README.md)

---

## QuickScout V5 workflow

For V5, also read [Development Status](docs/product/DEVELOPMENT_STATUS.md), the [Master Plan](docs/product/QUICKSCOUT_V5_MASTER_PLAN.md), and the [Baseline Recovery Record](docs/product/V5_BASELINE_RECOVERY.md). The V5 roadmap sets the priority for approved V5 work. The historical Big Five rollout has a separate operational gate.

- Start each phase in a separate worktree and scoped feature branch based on verified GitHub main. If an approved prerequisite is still in review, stack the branch on its verified head and target that prerequisite PR branch. Inventory local changes before touching a checkout and preserve local and untracked research.
- Keep the historical Salah release and synthetic V3 simulation reproducible and separately attributed. Keep provider definitions, source populations, missing evidence and usage rights visible.
- Verify the current phase and record test evidence and blockers. After scope and diff review, preserve the work in Git, push the feature branch, and open a PR. Record delivery and review status separately. Merge only with explicit approval. Follow-on phases start only within their approved scope.
- Keep credentials and restricted datasets outside Git. Obtain approval for provider purchases, deployment and scope expansions.

---

## Production release policy

- GitHub `main` is the code integration baseline. Production releases require separate, explicit owner authorization for the reviewed commit.
- Passing GitHub CI establishes integration readiness. Release approval is a separate decision.
- Preserve `git.deploymentEnabled.main: false` in `vercel.json` on future branches. Verify the safeguard applies before integrating changes that could trigger production.
- Before an authorized release, verify the exact reviewed commit, the Vercel project and production environment, and the current deployment and rollback target.
- Verify the existing live deployment stays unchanged during ordinary PR integration. See [the manual production release policy](README.md#manual-production-release-policy).

## Project Summary

QuickScout Football is an MVP scouting intelligence app. Users select a target player and filters; the app returns ranked replacement candidates with explainable scores. Data comes from seed files or Supabase; provider sync is staged for later phases.

**Stack:** Next.js 16, TypeScript, React 19, Tailwind, Supabase (optional), Vercel.

---

## Your Responsibilities

When working on the repository:

1. Understand the current phase ([PROJECT_STATUS.md](PROJECT_STATUS.md))
2. Prioritize [ROADMAP.md](ROADMAP.md) tasks correctly
3. Avoid future-phase work (auth, provider ingestion, cron jobs) unless explicitly requested
4. Preserve existing architecture and API contracts
5. Prefer minimal safe changes
6. Explain reasoning before major edits

### Current Priority Guidance

For the approved V5 Phase 8.3D.3 milestone, prioritize measured historical Analytics performance, regression coverage, and release evidence. Follow the [release-readiness record](docs/product/V5_RELEASE_READINESS.md). Modern performance and transfer fee feasibility retain their separate gates. Phase 8.1 permits documentation and authorized read-only sampling. Implementation, spending, training and deployment require separate approval. For legacy MVP maintenance, prefer scout workflow improvements before auth or provider expansion:

- Build on existing recommendation-run APIs and Supabase fallback patterns
- Prioritize recommendation history, run detail/replay, and candidate export UX
- Do not add auth, accounts, provider reconciliation, or schema-heavy watchlists unless explicitly requested

---

## Coding Rules

- Do not modify unrelated files
- Keep functions small
- Reuse existing patterns (`src/lib/`, `app/api/`, seed-first data access)
- Avoid unnecessary dependencies
- Prefer readability over cleverness
- Do not change API response shapes when adding ingestion or persistence

---

## Workflow

### Before coding

1. Analyze relevant files
2. Explain the planned approach
3. Identify risks

### After coding

1. Run verification (when possible):

   ```bash
   npm run lint
   npm run build
   npm test
   ```

2. Summarize changed files
3. Suggest the next logical step from [ROADMAP.md](ROADMAP.md)

---

## Roadmap Updating

If a task is completed:

- Mark it complete in [ROADMAP.md](ROADMAP.md)

If phase scope or architecture changes:

- Update [PROJECT_STATUS.md](PROJECT_STATUS.md)

---

## Output Style

Be concise and technical.
Prioritize actionable implementation details.

---

## Quick Reference

| Command | Purpose |
|---------|---------|
| `npm run dev` | Local development |
| `npm run lint` | ESLint |
| `npm run build` | Production build |
| `npm test` | Vitest unit + integration tests |
| `npm run smoke:local` | Production build + local smoke test |
| `npm run smoke` | Smoke test against `BASE_URL` (e.g. Vercel deploy) |
| `npm run smoke:supabase` | Smoke test including `GET /api/recommendation-runs` |

Seed-only local dev: leave Supabase env vars empty in `.env.local` (see [README.md](README.md)).
