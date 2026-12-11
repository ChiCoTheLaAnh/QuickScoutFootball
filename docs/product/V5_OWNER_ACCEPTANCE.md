# Historical Analytics owner acceptance

Test the integrated Phase 8.3 candidate at `02c537eeb712d2d39b120ee86ad118433df29f9c`. [PR #24](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/pull/24) and the [post-merge CI run](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/48828651561) establish the GitHub baseline. The production alias was verified on Ready deployment `dpl_7VawDj9q8pjZXMVAhe7qKG13G97e` at source commit `2cb40a8c9fcf57217276da506d29d15cb9a1c999`.

## Local build

Use a clean shell with Node 22 and no Supabase, provider, cron or private-preview environment variables. Use a fresh checkout without local credentials or private artifacts.

```sh
acceptance_dir="$(mktemp -d "${TMPDIR:-/tmp}/quickscout-acceptance.XXXXXX")"
git clone https://github.com/ChiCoTheLaAnh/QuickScoutFootball.git "$acceptance_dir/repo"
cd "$acceptance_dir/repo"
git switch --detach 02c537eeb712d2d39b120ee86ad118433df29f9c
npm ci
npm run build
npm run start -- --hostname 127.0.0.1 --port 3193
```

Open `http://127.0.0.1:3193`. In the same checkout in another terminal, run `BASE_URL=http://127.0.0.1:3193 npm run smoke`. For phone testing, bind the seed-only server to a private LAN IP and stop it when finished.

## Evidence still required

Complete the [owner accessibility matrix](V5_RELEASE_READINESS.md#owner-manual-checklist-and-known-limitations) on VoiceOver/Safari, NVDA/Chrome or Firefox, a physical phone and desktop browser zoom. Use 200% text-only scaling and 400% browser zoom from a 1280 CSS-pixel viewport. Record the SHA, date, device, browser and assistive technology versions, exact path, observed versus expected behavior, severity and evidence. Use PASS, FAIL or UNRESOLVED. Record unavailable platforms with the reason.

Run independent sessions with three football-informed scouts and obtain consent for anonymized notes. Start each session fresh. Allow 30–40 minutes and observe the first attempt unaided.

1. From Overview, ask for two historical wide forwards with at least 1,800 minutes in a competition the scout chooses. Ask them to cite evidence for shooting volume and completed forward-progress passes with units and season context.
2. Open the scout Similarity URL in the owner matrix. Ask the scout to choose a reference, narrow the candidates, explain a rank and a feature contribution, run focused comparison and recover the original five players.
3. Ask for a three-player shortlist on a worksheet. Require one observation and a video question per player and one concrete tradeoff between two players. Ask how Sterling's unavailable goals evidence and the absence of current feasibility evidence affect the decision. Have another scout assess shortlist relevance without seeing timing or assistance.

Capture time, completion, interpretation errors, help and shortlist relevance. The proposed threshold is two of three unaided end-to-end completions. Investigate recurring interpretation errors before sign-off.

## Release decision

The exact baseline passed lint, production build, seed-only smoke, 180 Vitest tests with three skips, 51 Chromium tests and nine separate cross-route cases. Offline parity reported zero failures and zero rank changes, and both frozen hashes matched. The historical Data Lab handoff completed 20/20 runs in each mode, production serial, production four-worker and CI-style dev four-worker. This result leaves the originating timeout unresolved.

The throttled mobile Data Lab table qualification on the integrated SHA had 27 valid measured trials out of 30 and one failed warmup. Chromium reported `ERR_NETWORK_CHANGED` and `ERR_NETWORK_IO_SUSPENDED`. An unthrottled desktop control and a legacy-CDP mobile control each passed five measured trials and three warmups. The ten affected resources later returned HTTP 200. The transport trigger remains unresolved.

The earlier PR #25 Similarity Back-navigation timeout is a separate incident. Its preserved Playwright snapshot shows focused Comparison still displayed when the mobile Feature evidence assertion timed out after the return-link click. The original head `f2d6d15` passed 20 serial and 20 four-worker zero-retry repeats. An intermediate review head reproduced it once in 20 four-worker runs. The trace shows the correct destination href and a completed click with the URL still on focused Comparison. The return link now uses standard browser navigation. The original snapshot and reproduced trace are retained in ignored local evidence under `.tmp/phase-8-4-first-full-suite/` and `.tmp/pr25-independent/repro-4/`. The initiating cause remains unconfirmed.

Hold release for manual evidence and an owner disposition of both intermittent reliability findings. Require exact-SHA green CI, protected publication boundaries, evidence and attribution checks, and verified Vercel safeguards. Follow the [staged promotion and rollback procedure](V5_RELEASE_READINESS.md#manual-release-and-rollback) after separate release authorization.
