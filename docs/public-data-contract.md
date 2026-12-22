# Public dashboard data contract

The dashboard is a renderer, not a source of portfolio data. Keep model execution and credentials out of this repository. This document describes a proposed acceptance gate; it does not certify the current history or authorize a migration.

## Daily closes
- Use the exchange trading-session date (`YYYY-MM-DD` in America/New_York), not the timestamp when the file was generated or the date when it is committed.
- Export after the official close, including scheduled early closes, and only when the portfolio and benchmark observations are both final for that same session. If a source is not ready, mark it pending or omit the benchmark; never substitute a stale quote.
- Reject duplicate session dates and nonpositive values. Never carry forward, interpolate, or relabel a value just to fill a gap. Resolve revisions against the source first and preserve the revision record.
- Keep publication time separate from session date. A fetch time or commit timestamp cannot prove what session a value belongs to.

## Benchmark
- Explicitly choose and document one series: market-price total return, price-only market close, or NAV total return. Document provider, currency, distribution treatment, and time convention.
- Before accepting a replacement, compare a sample of day-to-day moves to the chosen source and test a distribution day, an early close, and a missing observation. Keep the badge pending if provenance cannot be verified.
- Relative statistics require the same session coverage as the portfolio. Missing values must remain missing.

## Changing the displayed series
- Obtain approval for the exact aggregate publication and its start date. Rebase each independent series to its own starting value; never join results from different strategies in a single continuous curve.
- Label live performance and backtests separately. A change in publication version should not overwrite old dates, silently change the benchmark, or reveal parameters.
- The public feed may include approved aggregate daily portfolio and benchmark values and non-sensitive methodology metadata. It must not include orders, holdings, weights, signals, model definitions, private filenames, account identifiers, or unpublished backtests.

## Minimum acceptance checks
1. Known Friday-to-Monday trading sequence, including a full exchange holiday and a shortened session.
2. Before-close export is blocked; two different session dates cannot be paired.
3. Duplicate and stale observations fail without changing the last accepted publication.
4. Historical-series boundaries, benchmark gaps, and backtest vs live are visible.
5. Public file and site review confirm that only approved aggregate fields are present.

## Source acceptance fixtures (synthetic; no portfolio inputs)

Use a fixed exchange-zoned clock and explicit observation timestamps. These are test inputs, not proposed historical corrections. Session schedule source: https://www.nyse.com/trade/hours-calendars.

| Scenario | Expected acceptance |
| --- | --- |
| Thu 2026-12-24 at 17:59 UTC (12:59 Lima, 12:59 New York) | Pending; shortened session has not closed. |
| Thu 2026-12-24 at 18:01 UTC, final daily observation explicitly labeled 2026-12-24 | Eligible only if both required series are final and the same session. A close time alone is insufficient. |
| Fri 2026-12-25 | Closed; no new session row. |
| Mon 2026-12-28 with a final Thu 2026-12-24 observation only | Pending; never relabel the prior close. |
| An undated, intraday, stale, or differently adjusted quote | Reject for the requested closing series; do not substitute. |
| A later re-run finds a contradictory row for an already published date | Preserve original evidence; flag for source review. Apply no automatic date change or revision. |

When a closing observation is missing, a later successful run should be idempotent for the exact session and publication identity. Test both the incomplete-input rejection and the valid exact-session acceptance without using production data or model credentials.
