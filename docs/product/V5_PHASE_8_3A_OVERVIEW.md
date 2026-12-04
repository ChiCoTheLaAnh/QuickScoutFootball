# Phase 8.3A production shell and historical Overview

PR #16 integrated at `2cb40a8c9fcf57217276da506d29d15cb9a1c999` after exact-head Actions run 47242291695 passed. The new production landing page is `/`. Recruitment navigation exposes the existing recommender at `/recommender`, dashboard, synthetic brief and V3. The historical study and its Explorer and Data Lab routes remain available. The Comparison and Similarity links use the published study views pending their dedicated phases.

## Architecture

- The Cobalt light token scope is the navigation shell and Overview. Existing page styles and data flows remain in place.
- The reusable identity row shows original initials, named player, historical club affiliations, competition, season and the wide-forward reference context. It uses no portraits, logos or inferred tactical roles.
- Overview uses the verified 152-player public Wyscout release, existing cohort filtering, scatter rows and histogram utilities. Candidate filters affect leaderboard eligibility and point emphasis. Reference dots, medians and histogram counts stay fixed. Profile links open the existing statistical view with its published percentiles.
- URL contract version `av=1` pins the public dataset, season and cohort and carries cohort filters, search, player, comparison player, leader metric and XY axes. Existing query keys still work. An explicit analytical query wins over session state, including an explicit default link. A bare Overview restores its last versioned state within the tab. Other routes use their existing URL defaults for bare direct links. Overview controls push browser history. Navigating through the shared shell or report links carries the current context.

## Version 1 state and route behavior

Shared Analytics links carry versioned state between routes. Only Overview restores a bare URL from tab session storage. A URL containing any recognized analytical key takes precedence, even if a value falls back to a default. Unknown keys alone do not override the saved Overview state. Overview and Explorer decode the versioned candidate state. Unknown versions fall back to v1 defaults there. Data Lab and the historical study retain their legacy URL readers.

| Field | Overview | Explorer | Data Lab | Historical Similarity and Comparison |
| --- | --- | --- | --- | --- |
| `av`, dataset, season, cohort | Parses the version and uses the fixed public 2017/18 wide-forward release | Same | Uses the fixed release | Uses the fixed Salah study |
| `league`, `club`, `minMinutes`, `minWideShare`, `completeOnly` | Filters leaders and emphasizes matching points | Filters the candidate table | Filters chart candidates | Carries values in links |
| `q` | Filters candidates | Filters the candidate table | Carries search in links and shows a notice | Carries search in links and shows a notice when candidate filters are active. Its local shortlist search uses `search`. |
| `player` | Selects the inspector | Carries the ID in navigation and opens the clicked player in report links | Selects a chart profile | Selects a report profile |
| `compare` | Carries the ID | Carries the ID | Selects a comparison profile | Selects the second player on the Comparison tab |
| `metric` | Sets the leader metric and fixed-reference distribution | Carries the metric | Sets the Distribution measurement | Carries the metric |
| `x`, `y` | Sets the scatter axes | Carries the axes | Sets the Scatter axes | Carries the axes |

Overview and Explorer fold accents and normalize whitespace in names and search terms. Competition, club and club-name search must match the same recorded stint. Minimum minutes, minimum wide share and completeness apply to season-level observations. Reset restores the release thresholds of 1,200 minutes and 60% wide share, clears club, competition and search, and turns off complete-only filtering. Metric, axes, selected players and the reference population survive reset. Data Lab continues to use fixed bin boundaries with counts from its filtered candidate set.

## Boundary and evidence

Phase 8.3B owns richer profiles, multi-metric Explorer and comparison workflows. Phase 8.3C owns the full production Data Lab and Similarity workflows. Phase 8.3D owns cross-route and accessibility quality work. Recruitment brief and shortlist development follow their separate phases. Public similarity remains Salah-specific. The 2,571-profile research cohort, modern coverage and valuation remain outside the application.

The browser checks exercise keyboard entry, desktop and mobile overflow, candidate filtering without changing reference bins or median, missing observations, URL precedence, browser history, reload and Explorer handoff. The frozen historical and synthetic artifacts retain their digests. Representative light contrast ratios on white are 17.74:1 for text, 7.58:1 for secondary text and 6.70:1 for links. Independent screen-reader testing remains open.

[Desktop](evidence/v5-production-overview/desktop-overview.png) · [Mobile](evidence/v5-production-overview/mobile-overview.png)

[Desktop with inherited filters](evidence/v5-production-overview/desktop-overview-filters.png) · [Mobile with inherited filters](evidence/v5-production-overview/mobile-overview-filters.png)
