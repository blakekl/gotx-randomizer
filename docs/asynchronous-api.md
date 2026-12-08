# Asynchronous API foundation

## Configuration and current ownership

Set the public build-time Vite variable `VITE_GRAPHQL_ENDPOINT` to an absolute
HTTP(S) GraphQL endpoint, for example `https://api.example.test/graphql`.
Rebuild after changing it. This is public configuration, not a secret. URLs with
credentials or fragments are rejected. Requests use native `fetch`, JSON POST,
and `credentials: 'omit'`; no authentication headers or SQLite fallback exist.
Cross-origin access still requires the API operator's CORS configuration.
No deployed API or production data is needed to run the synthetic tests.

This is a data foundation, not a page cutover. Existing routes still use
`DbStore` and browser SQLite; randomizer pools are still read eagerly there.
`SettingsStore` still owns the existing `completed` and `userName` localStorage
keys and numeric hidden-game IDs. Home remains navigation-only. Route migration
belongs to GOTX-08/09, with full SQLite retirement/cutover in later roadmap work
(GOTX-08/09/10/11). Constructing `RootStore` makes no API request.

## Feature ownership and usage

`RootStore.apiStore` exposes independent `currentWinners` and keyed `game`
features. Future consumers can explicitly invoke:

```ts
await rootStore.apiStore.currentWinners.load();
await rootStore.apiStore.game.load(gameId); // positive GraphQL Int, not an external ID
```

Observe `status`, `data`, and `error` with existing MobX/observer consumers.
Status is `idle`, `loading`, `success`, `empty`, or `error`. Data is null before
completion and on failure; a completed empty winner list is `[]`, while an absent
game is null with status `empty`. No partial page results are published.
`await load()` settles after state publication and handles failures in the feature
state rather than rejecting. Consumers must inspect status, not infer success
from promise resolution. The lower-level operation/client functions do reject.
Call methods on their feature instance (do not detach them).

- `retry()` repeats the last requested key and clears previous error/data while
  loading. Before any load it is a no-op. It does not automatically retry HTTP
  failures or rate limits.
- Concurrent `load()` calls for the same feature/key share the exact pending
  promise. This is single-owner coalescing, not a cache or independent subscriber
  cancellation contract. A completed feature reloads on the next explicit load.
- A new game key aborts/invalidates its previous request. There is no global game
  cache and no cross-feature or cross-root request sharing.
- `cancel()` invalidates pending results, aborts transport, clears visible state
  to `idle`, and allows later loads. Route owners should cancel on navigation or
  unmount. Multiple independent route consumers should not assume ownership of
  the same shared feature's cancellation.
- `apiStore.dispose()` permanently cancels both features and disables new loads.
  Reserve it for the end of that root's lifetime; use `cancel()` for reusable
  route cleanup. Native abort asks fetch/body consumption to stop; request identity
  checks also prevent late results or errors replacing newer state, even if a
  transport ignores abort. An ignored/stalled abort can leave that old caller's
  promise pending; it cannot publish state. There is no added transport timeout.

## Typed boundary and errors

`src/api/operations.ts` owns explicit operations and the sole wire-to-domain
adapter. `CurrentWinner` and `ApiGame` match the selected API fields, including
nullable string arrays. Arrays retain every member in order, not comma-joined
SQLite values. CurrentWinner exposes a resolved `title`, not regional fields;
the game lookup preserves `titleUsa`, `titleEu`, `titleJp`, `titleWorld`, and
`titleOther`. API internal record IDs remain Int numbers. External GraphQL ID
fields (`screenscraperId`, `igdbId`) are opaque strings or null; never convert
them through Number or reuse the numeric SQLite `Game` model.

The transport returns unknown data until the adapter validates it. Missing
selected fields, wrong scalars, numeric external IDs, null list members and invalid
envelopes fail rather than being defaulted. Schema Int fields require integers;
the shared transport does not round or truncate numbers (future Float operations
must validate their own Float contract).

`error.kind` separates `configuration`, `network`, `http`, `json`, `graphql`,
`payload`, `pagination`, and `input`. Non-2xx HTTP, invalid JSON, GraphQL errors
including data-plus-errors, and malformed payloads never become empty/success.
Server error messages are not displayed verbatim. No automatic fallback, response
repair or partial-data acceptance is performed.

## Complete bounded pagination

`currentWinners` requests one root sequentially with explicit limit 100 and offset
0, 100, ... until a short page, including an empty terminal page for exact
multiples. Its selected fields at that page size are below the API's default
complexity budget. The backend max limit is 500 and max offset is 100000; a full
page at the ceiling fails explicitly rather than claiming completeness. Oversized
pages and repeated full-page content also fail. Whole pages, not game IDs, are
compared: the schema exposes no unique nomination-row ID and the same game can
legitimately occur more than once. Nothing is silently deduplicated or truncated.

Pagination assumes a stable dataset; offset-based APIs cannot guarantee a single
snapshot across concurrent backend writes. HTTP/rate failures at any page discard
the aggregation and surface an error. Request count, retained results and repeated
page tracking are bounded by the backend offset range, but strings/response bytes
are not separately capped here. There is no full database request, parallel page
fanout, or background prefetch.

## Local verification

```sh
npm test -- src/__tests__/unit/stores/ApiStore.test.ts
npm test
npm run build
npm run lint
git diff --check
```

The focused suite stubs the native fetch boundary with synthetic native Response
objects and deferred responses; it exercises real RootStore, MobX, client,
validation, pagination and lifecycle behavior. It is not a live API/schema
execution, browser CORS, route migration, or production deployment test. Existing
settings and route suites remain regression gates. Repository-wide lint currently
has pre-existing ThemeDetail unused-disable errors and a Games hook warning;
keep those visible rather than repairing unrelated route code in this foundation.
