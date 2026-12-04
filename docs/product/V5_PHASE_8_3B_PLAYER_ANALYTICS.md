# Phase 8.3B Player Analytics

Player Explorer, Quick Inspector, Player Profile and Comparison share the verified public Wyscout release. The separate Salah study keeps its historical routes and published ranks. Overview links open the new Performance profile. Data Lab retains its existing analysis and report links.

## Explorer and player evidence

Overview prioritizes non-penalty goals, tagged key passes and completed forward-progress passes. Scoring adds non-penalty shots and shots on target, including the latter metric's penalty observations. Creation covers tagged key passes. Progression covers completed forward-progress passes and shows general pass completion as context. Defending covers tagged interceptions. Custom lets the user select any supported measurement. The Performance profile shows each definition, unit and fixed reference denominator. Pooled season measurements describe historical stints and the wide-forward reference population.

Raw values and percentiles use published observations. An observed zero displays as zero. Missing measurements and missing percentile values are explicit. Sort ties use player IDs, with missing results at the end in either direction. Search and candidate filters determine which rows appear. Percentiles always come from the frozen fit.

Quick Inspector uses the active metric columns and exposes full profile and comparison actions. Its keyboard focus returns to the triggering player or the search field when that row is outside the current results. The public analytics cohort has no shared recruitment shortlist storage. Profile similarity shows the top five published category-weighted Salah results and links to the complete historical study.

Comparison shows all selected profiles in a horizontally scrollable table. With a reference selected, differences are player minus reference in the metric's original units or percentile points. Optional radar selection displays at most three complete percentile profiles using separate line patterns and names. Incomplete profiles continue to contribute observed values in the table.

## URL state and local display choices

Phase 8.3B adds optional fields to `av=1`. Existing URLs use the original defaults. Shared links carry the accepted fields. Explorer, Profile and Comparison read URL state directly on reload and browser navigation.

| Field | Consumed by | Behavior |
| --- | --- | --- |
| `preset`, `columns` | Explorer and Quick Inspector | Defaults to Overview. Custom columns are ordered and deduplicated. Invalid columns are ignored. |
| `display` | Explorer table | Defaults to Both. Raw Only and Percentile Only affect the table; analytical values and sorting are independent. |
| `metricSort` | Explorer table | Uses `metric.raw.desc` or `metric.percentile.asc` syntax with either direction. Missing or invalid sorts and sorts for hidden columns fall back to name. The historical study retains its own `sort` key. |
| `player`, `section` | Overview, Explorer and Profile | Existing player ID opens the inspector or profile where applicable. Unknown profiles show a recovery link. Profile supports `overview`, `performance`, `similar` and `comparison`. |
| `players`, `reference` | Explorer, Profile and Comparison | Ordered comma-separated player IDs, capped at five and deduplicated. Comparison keeps IDs in the public release and accepts the reference only when selected. A legacy `player` and `compare` pair supplies the initial selection when `players` is absent. An explicit empty `players` overrides the legacy pair. |

Explorer search typing replaces the current history entry. Preset, filter, inspection, sort, display, reference and selection actions push entries. Profile sections are normal links. The Explorer filter disclosure and Comparison's chart-only radar selection are local UI preferences. Only a bare Overview may restore its session state as documented in the Phase 8.3A contract. Unsupported versions fall back to default analytical state in v1 consumers. Data Lab and the Salah study continue to apply their legacy fields.

## Review evidence

- Explorer table. [Desktop](evidence/v5-player-analytics/explorer-table-1440.png) · [Mobile](evidence/v5-player-analytics/explorer-table-390.png)
- Quick Inspector. [Desktop](evidence/v5-player-analytics/explorer-1440.png) · [Mobile](evidence/v5-player-analytics/explorer-390.png)
- Performance profile with an unavailable observation. [Desktop](evidence/v5-player-analytics/profile-1440.png) · [Mobile](evidence/v5-player-analytics/profile-390.png)
- Five-player comparison with reference differences. [Desktop](evidence/v5-player-analytics/comparison-1440.png) · [Mobile](evidence/v5-player-analytics/comparison-390.png)

Data Lab redesign and full Similarity Discovery remain Phase 8.3C. Integrated recruitment and broader accessibility validation remain follow-on work.
