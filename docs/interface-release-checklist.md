# Interface release checklist

This branch improves presentation and usability without changing the portfolio data, calculation formulas, or underlying model. It is a candidate until a browser smoke test and explicit release decision.

## Before release
- Compare this branch to the current `main`. Only the dashboard HTML, interface tests, and this checklist should change. The aggregate CSV and private sources must remain untouched.
- Run `node --test tests/interface-table.test.cjs`.
- With the same public input file, compare NAV validation, annualized figures, benchmark comparison, drawdown, and each period against `main`; values should remain identical.
- Verify HTML IDs, labels, table headings, anchor destinations, and the absence of third-party loaded assets.

## Browser smoke test
- Desktop: load the graph, select a one-month period, reset to total, and toggle VOO drawdown. The dates and values must match the same data and period in the current deployment.
- Test at viewport widths of about 320 and 390 CSS pixels, and a desktop width. Ensure no page-level horizontal scrolling; the monthly table may scroll horizontally, with the year remaining visible.
- Check System, Light, and Dark themes, labels, keyboard focus and chart controls. The series must be distinguishable without color alone. With the chart keyboard-focused on an earlier date, resize or refresh without changing the range; that date and the tooltip should remain visible. If that date no longer exists, the cursor should choose the last available observation.
- Open chart data and drawdown data. In a synthetic history above 100 rows, go next/previous, alter the selected range, and check the visible count. In short histories, no pager is needed.
- Download a selected range. Confirm the CSV includes only aggregate observations for that range, and missing benchmark values remain blank.
- Simulate a failed feed (not by changing public data). A clear retry control should appear; the last valid screen should remain available. Adjust frequency/risk-free rate while the error is visible; it must not disappear until a successful load or a deliberate new attempt.
- Import a synthetic CSV locally. Confirm an explicit unpublished/local indicator, no file name displayed, and no upload/network transfer.
- Inspect visual output, rather than relying solely on unit tests. Record browser, viewport, and observed result for each view.

## Release and rollback
- Keep the financial-validation candidate separate; an interface release does not approve data relabeling or suppress metrics on the live site.
- Do not overwrite a newer main or modify the public data. Apply only the reviewed HTML changes after authorization.
- Capture the exact current `main` HTML blob before updating. On rollback, restore only that HTML if the deployed candidate remains the current blob; never overwrite an intervening edit. Verify the exact GitHub Pages deployment job and the actual site afterward.
- If a regression occurs, restore the previous reviewed HTML revision if authorized by the release flow and verify the rollback. Preserve the data feed unchanged.
