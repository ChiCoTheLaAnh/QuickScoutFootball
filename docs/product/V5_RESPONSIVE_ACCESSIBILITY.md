# Phase 8.3D.2 responsive UX and accessibility

Baseline `d4f4210231fe4792e7e84352fe7c7ebc14869f79` integrated PR #22 with [passing main CI](https://github.com/ChiCoTheLaAnh/QuickScoutFootball/actions/runs/47863737867). The release continues to use the 152 historical profiles and the 151-profile complete-case similarity fit.

## Interaction and evidence

- Similarity uses the same evidence rows in mobile metric cards and the wider semantic table. Raw values, published percentile denominators, signed differences, and contributions remain available. Distance ranking keeps full calculation precision.
- Data Lab scatter has one tab stop. Left and Right navigate points ordered by X, then Y, then numeric player ID. Home and End jump to the ends. Enter or Space opens the inspector. Its return button restores the point or observation-row control. Touch taps with multiple nearby players offer a labeled chooser. Dots, reference axes, and median coordinates retain their values. The observation table includes incomplete profiles.
- Overview has a player selector with axis readings and a list of reference histogram values. Data Lab distribution bins expose range, full-cohort count, and matching count. Comparison exposes published values in its measurements table. The legacy study radar now includes the corresponding mean percentile values in a disclosure.
- Narrow analytics navigation wraps rather than clipping destinations. Dense tables retain semantic headers and localized keyboard-accessible scroll regions.

## Browser and human checks

Chromium checks cover the principal routes at 320, 390, 768, 1024, and 1440 CSS pixels, mobile evidence, keyboard inspection and focus return, and emulated touch disambiguation. The axe scan uses applicable WCAG 2.0, 2.1, and 2.2 A/AA rules on representative Discovery, Lab, Comparison, Explorer, Profile, and Overview content states. Existing acceptance tests cover shared URL state, published rankings, and legacy workflows. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

PR #23 is integrated. The operator checklist and release gate are tracked in the [release-readiness record](V5_RELEASE_READINESS.md). Manual verification remains pending. On a real touch device, check crowded-point selection, cancellation, and scroll gestures. In VoiceOver with Safari and NVDA with Chrome or Firefox, check announcements, chart controls and alternatives, table headers, and return focus. With keyboard and zoom, check visible and unobscured focus, 200% text resizing, contrast and non-color cues, and 320 px reflow. Record browser, device, criterion, and outcome before making a conformance claim.

## Screenshot evidence

| State | Before | After |
| --- | --- | --- |
| Similarity evidence | [Desktop](evidence/v5-responsive-accessibility/before-desktop-evidence.png) · [Mobile](evidence/v5-responsive-accessibility/before-mobile-evidence.png) | [Desktop](evidence/v5-responsive-accessibility/after-desktop-evidence.png) · [Mobile](evidence/v5-responsive-accessibility/after-mobile-evidence.png) · [320 px](evidence/v5-responsive-accessibility/after-320-evidence.png) |
| Data Lab scatter | [Desktop](evidence/v5-responsive-accessibility/before-desktop-scatter.png) · [Mobile](evidence/v5-responsive-accessibility/before-mobile-scatter.png) | [Desktop](evidence/v5-responsive-accessibility/after-desktop-scatter.png) · [Mobile](evidence/v5-responsive-accessibility/after-mobile-scatter.png) · [320 px](evidence/v5-responsive-accessibility/after-320-scatter.png) |
| Five-player Comparison | [Desktop](evidence/v5-responsive-accessibility/before-desktop-comparison.png) · [Mobile](evidence/v5-responsive-accessibility/before-mobile-comparison.png) | [Desktop](evidence/v5-responsive-accessibility/after-desktop-comparison.png) · [Mobile](evidence/v5-responsive-accessibility/after-mobile-comparison.png) · [320 px](evidence/v5-responsive-accessibility/after-320-comparison.png) |
