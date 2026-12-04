# Phase 8.3A production shell and historical Overview

PR #16 integrated at `2cb40a8c9fcf57217276da506d29d15cb9a1c999` after exact-head Actions run 47242291695 passed. The new production landing page is `/`. Recruitment navigation exposes the existing recommender at `/recommender`, dashboard, synthetic brief and V3. The historical study and its Explorer and Data Lab routes remain available. The Comparison and Similarity links use the published study views pending their dedicated phases.

## Architecture

- The Cobalt light token scope is the navigation shell and Overview. Existing page styles and data flows remain in place.
- The reusable identity row shows original initials, named player, historical club affiliations, competition, season and the wide-forward reference context. It uses no portraits, logos or inferred tactical roles.
- Overview uses the verified 152-player public Wyscout release, existing cohort filtering, scatter rows and histogram utilities. Candidate filters affect leaderboard eligibility and point emphasis. Reference dots, medians and histogram counts stay fixed. Profile links open the existing statistical view with its published percentiles.
- URL contract version `av=1` pins the public dataset, season and cohort and carries cohort filters, search, player, comparison player, leader metric and XY axes. Existing query keys still work. An explicit analytical query wins over session state, including an explicit default link. A bare Overview restores its last versioned state within the tab. Other routes use their existing URL defaults for bare direct links. Overview controls push browser history. Navigating through the shared shell or report links carries the current context.

## Boundary and evidence

Phase 8.3B owns richer profiles, multi-metric Explorer and comparison workflows. Phase 8.3C owns the full production Data Lab and Similarity workflows. Phase 8.3D owns cross-route and accessibility quality work. Recruitment brief and shortlist development follow their separate phases. Public similarity remains Salah-specific. The 2,571-profile research cohort, modern coverage and valuation remain outside the application.

The browser checks exercise keyboard entry, desktop and mobile overflow, candidate filtering without changing reference bins or median, missing observations, URL precedence, browser history, reload and Explorer handoff. The frozen historical and synthetic artifacts retain their digests. Representative light contrast ratios on white are 17.74:1 for text, 7.58:1 for secondary text and 6.70:1 for links. Independent screen-reader testing remains open.

[Desktop](evidence/v5-production-overview/desktop-overview.png) · [Mobile](evidence/v5-production-overview/mobile-overview.png)
