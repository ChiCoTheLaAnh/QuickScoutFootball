# 2017/18 public recruitment integration

The recruitment route opens the Wyscout study. The V3 simulation remains at /dashboard/recruitment/v3. Its synthetic decision brief remains available at /dashboard/recruitment?demo=1. Separate workspaces consume separate typed inputs. Switching routes starts the destination study with its own target and selection.

The server adapter reads the versioned Phase 4.4 release from research/wyscout2017/release. It hashes the exact bytes before parsing, validates the version, profile structure, attribution and seven source records, and rejects a changed file. The isolated production build's Next.js file trace includes the release. App startup and rendering require neither Python, raw events, private files nor provider credentials. For research reproduction see research/wyscout2017/README.md and the profiling and release READMEs.

All five list orders use frozen ranks. The rank column remains the published rank during searches and secondary sorts. The 150 candidates are followed by Sterling's unranked descriptive profile. Salah is the comparison target. Percentile bars and comparison cells preserve null. The radar averages published percentile levels within a dimension for visualization; the distance table uses published squared terms. Video questions appear only where supplied by the release. PCA remains available in the robustness results. Each of the five principal methods has four pairwise comparisons, producing ten distinct benchmark rows.

## Working with the published cohort

Recruitment opens the Salah shortlist. The Player Explorer and Data Lab read the same validated release. Explorer includes Salah and Sterling alongside the 150 ranked candidates. A league or club filter matches historical stints. Season totals remain pooled across those stints.

The comparison table supports any two released profiles. Subtracting their recorded values gives a signed difference in the original units. The published squared distance contributions describe a candidate against Salah. For other pairs, use the measurements and their original reference percentiles.

In the Lab, select two measurements for a scatter plot or one for a distribution. The observation count applies to the selected metrics and filters. Sterling contributes to a shots distribution and drops out of a plot requiring non-penalty goals. Distribution bin boundaries stay fixed when narrowing the cohort. Filters can narrow the 152 released profiles. For a wider definition of eligibility, consult the 27 published sensitivity comparisons under Study methods.

## Governance and readiness

The only added player-level runtime file is the approved 158,983-byte research JSON, SHA-256 08859017c024dd07261808506f801d704e63810b6d92bc7ba677cde5ea30a254. Its seven Figshare sources, CC BY 4.0 license, transformations and limitations are accessible within the report. The raw acquisition cache and private FBref and Transfermarkt artifacts are outside this checkout. Production dependency tracing identified only the approved JSON for the Wyscout data. No production sharing validator or V2/V3 score or input was edited.

## Workspace verification

The local production build passed all 15 Playwright scenarios, including Explorer, Data Lab, mobile shortlist restoration, five published ranking orders, arbitrary-player comparisons and the separate synthetic simulation. At 390, 768 and 1440 pixels, automated WCAG 2/2.1 A/AA scans reported zero violations in the nine route states checked at each width. These checks cover the tested interactions and default views.

The original mobile workflow could search for Philipp and compare him with Salah. In the refined workspace, searching for Philipp, opening his report, choosing Comparison and selecting Depay displays their seven measurements. Returning to the shortlist restores the search. This walkthrough verifies the interaction; recruitment accuracy and analyst time savings still require human evaluation.
