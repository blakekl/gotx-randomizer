# Statistics tab loading

## Contract

Statistics uses one route-local request owner for each of Nominations,
Completions and Time to Beat. Completed tab results survive tab navigation only
while the Statistics route is mounted. Leaving/reloading the route discards the
cache. No persistent storage, background refresh or automatic retry is added.
Unfinished work is canceled on tab departure; identity checks prevent obsolete
responses from publishing. Explicit Retry starts a fresh traversal after failure.

Each GraphQL page-round includes only unfinished chart series, with stable
statistic-key aliases, the existing filters/two-scalar selections, limit 100 and
individual offsets. A short page terminates a series; an exactly full page needs
a subsequent page, including an empty sentinel for exact multiples. For series
lengths N_i, a successful cold tab needs max_i(floor(N_i / 100) + 1) requests,
excluding canceled attempts. A completed warm tab needs zero. Server alias,
complexity, rate and deadline limits are unchanged.

All rows remain ordered and duplicate labels remain separate. Existing numeric,
null, date, year and rounding mappings are reused from the single-series loader,
which remains available. Missing/malformed aliases or rows, oversized pages,
repeated full pages and overflow beyond offset 100000 reject the whole load,
never publish a partial success. Offset pagination assumes a stable backend
dataset and cannot provide snapshot isolation across concurrent writes.

## Implementation evidence, not acceptance

A pre-edit HTTP regression observed six requests for cold Nominations where the
bounded contract requires one. The same regression now passes. Focused tests
cover batching/maps/filters, numeric/null mapping, continuation and sentinels,
validation/bounds, cache lifetime, pending ownership, cancellation and explicit
recovery. Some expanded controls were added after the initial implementation;
they are regression evidence, not individually claimed pre-edit behavioral RED.

The implementation full suite passed 618 tests across 44 files. Isolated
TypeScript/Vite builds, lint and the ordinary-build SQLite distribution scan
passed. Existing React/Router/slider test diagnostics and Vite bundle-size
warnings remain; passing commands do not imply warning-free output.

A real compiled local API with disposable synthetic PostgreSQL and a Chromium
browser exercised all 22 series against independently paginated API results.
Large-fixture cold rounds were 2/3/2 for Nominations/Completions/Time to Beat,
matching the formula. Exact-100 sentinel termination and visible chart row 201
passed. Six completed-tab navigation cycles made zero additional requests and
had zero healthy 429 responses; sub-100 fixtures needed one successful request
per cold tab. Mobile-width revisits and an obsolete held-response control also
passed. The unchanged default limiter was deliberately exhausted only after
healthy controls; an actual HTTP 429 rendered an error, did not auto-retry, and
explicit Retry recovered after its normal window elapsed.

An earlier last-page browser assertion failed because the harness click landed
on the HTML element rather than the offscreen pagination link. Capture tracing
proved that target; scrolling the link into view produced an actual link click,
page 21 current state and visible row 201 without a product-code change. The
original failures and the corrected complete run remain distinct private receipts.

This is synthetic implementation evidence, not reproduction of the original
human rate-limit sequence, a guarantee against all future 429s, independent QA,
physical-device/Safari proof or production acceptance. Independent source review,
separate behavioral verification, human UI acceptance and release remain gates.

## Commands

With existing matching-lock dependencies:

    npm test -- src/__tests__/unit/api/statisticsTabs.test.ts src/__tests__/integration/pages/StatisticsRequests.test.tsx
    npm test
    npm run build -- --outDir .local/implementation-dist
    npm run lint
    node scripts/check-distribution.mjs
    git diff --check

The live synthetic API/browser harness and raw operational evidence are private,
not part of Vitest discovery or production distribution. No backend, dependency,
lockfile, persistent-settings or unrelated collection-loader change is required.
