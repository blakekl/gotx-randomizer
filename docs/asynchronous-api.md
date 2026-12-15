# Asynchronous API foundation

## Configuration and current ownership

Set the public build-time Vite variable `VITE_GRAPHQL_ENDPOINT` to an absolute
HTTP(S) GraphQL endpoint, for example `https://api.example.test/graphql`.
Rebuild after changing it. This is public configuration, not a secret. URLs with
credentials or fragments are rejected. Requests use native `fetch`, JSON POST,
and `credentials: 'omit'`; no authentication headers or SQLite fallback exist.
Cross-origin access still requires the API operator's CORS configuration.
No deployed API or production data is needed to run the synthetic tests.

Games browsing, direct game details/nominations, Randomizer, themes, theme details,
users and statistics now use the API. No route mounts a SQLite boundary.
The obsolete frontend SQL modules, DbStore, compatibility slot, dump parser and
`updb` command are removed, together with SQLite drivers/types and browser Node
polyfills. Game/theme displays accept API games only; nominations always use the
existing asynchronous API feature, including empty/error/Retry. Older presentation
scenarios adapt synthetic rows in test-only helpers, not the production RootStore.
`src/gotx-randomizer.sqlite` remains exact recovery-only bytes, not a build/test
input or distribution asset. Human-owned recovery tooling/inputs are preserved.
Source cleanup is not production cutover or a claim of independent browser QA.

`SettingsStore` still owns only the existing `completed` and `userName`
localStorage keys and numeric hidden-game IDs. Pool toggles, Include hidden and
HLTB filters retain their reset-on-reload behavior. Home remains navigation-only.
Constructing `RootStore` makes no API request or legacy database initialization.

## Feature ownership and usage

`RootStore.apiStore` exposes independent `currentWinners` and keyed `game`
features. Consumers can explicitly invoke:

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
node scripts/check-distribution.mjs
node scripts/check-test-discovery.mjs
node --test scripts/check-distribution-assets.mjs
node scripts/check-source-cleanup.mjs
```

The focused ApiStore suite stubs the native fetch boundary with synthetic native
Response objects and deferred responses. It exercises real RootStore, MobX,
client, validation, pagination and lifecycle behavior, not live CORS or deployment.
Mounted route tests separately cover direct-route changes, ignored aborts,
late results, loading/empty/error/Retry and absence of legacy initialization.

The separate native Node distribution regression invokes the ordinary
`npm run build -- --outDir .local/packaging-correction/dist` (including TypeScript
checking). It requires generated HTML and JavaScript, scans every output file for
snapshot/WASM extensions and magic bytes, SQL.js/WebAssembly loader text, snapshot
references and encoded SQLite headers, including disguised file extensions.
It does not filter or quarantine build output. An optional isolated output argument
such as `.local/packaging-correction/reviewer-dist` keeps independent evidence apart.
Run from the repository root with existing matching-lock dependencies; no service,
database, install or private data inspection is needed. Only the chosen isolated
build directory is regenerated; existing previews and `dist/` are not touched.
The script is deliberately outside Vitest's test naming/discovery because it is a
Node production-packaging gate, not a jsdom component test. Browser behavior and
network verification remain separate independent gates. This scan is not a general
detector for arbitrary encrypted/compressed/obfuscated databases.

Vitest excludes private `.local/**` operational harnesses in addition to its
standard default exclusions. `node scripts/check-test-discovery.mjs` checks the
ordinary files-only discovery list without collecting or importing those harnesses,
and requires representative unit and integration tests to remain discoverable.
Run this separate native Node regression before `npm test` when auditing discovery;
it does not replace the full test gate or run the private browser/API fixtures.

## Games and randomizer route contract

`loadGamePools` completes enabled pools sequentially using `gamesByNomination`:
GotM and RPG winners use `winner: true`, runner-ups use `winner: false`, and
Retrobits has no winner filter. The API's runner-up semantics exclude ever-winners
of that program. Results deduplicate by internal game ID across pools. With no
pools selected, no all-games request is made. Regional-title search/fallbacks,
HLTB filtering, hide/unhide and reroll operate on the fully loaded result.

`loadGameNominations` uses `nominationDataByGameId` for the selected numeric game
ID. It preserves distinct nomination rows; there is no title join or new
completion-summary/count UI. Both operations use explicit 100-row sequential
pagination and the same range/progress/error safeguards described above.

Mounted routes use `useFeature` for independent feature ownership and cancel on
key change/unmount. `LoadFeedback` separates loading and actionable Retry from
successful empty/not-found results. Reroll stays unavailable until data is ready.
The singleton ApiStore features remain available for other explicitly owned uses.

## GOTX-08 acceptance evidence

Independent code review approved the unchanged application/test candidate;
independent behavioral verification passed against the same 27-file freeze
(SHA-256 `942864adc893d48fa1479cfb2f2188ab2c0fa9cd1063d75bf69a1f8499c1f03a`).
The original freeze and reports are retained. Publication subsequently removes
one extra EOF blank line from `src/api/useFeature.tsx`; its SHA-256 changes from
`51cb76e708a9af043baf2102df7b35a66265b5eb146e2e75e7864d0be0ceb319`
to `077cea5903f271fbbea6394dd0d73264a66efa2ffc955167e97dffd589f411ca`.
All other application/test bytes remain unchanged. The correction requires a
fresh staged whitespace check, tests/build and independent exact-delta review;
the original browser QA is retained only by verified behavioral equivalence,
not described as a fresh browser execution. This engineering documentation
reconciliation is subsequent coordinator work, outside the original freeze.

- Full frontend suite: 557 tests across 37 files passed. The 26 focused route/
  operation controls and 41 ApiStore controls are included, not additional tests.
- TypeScript/Vite builds passed in isolated output directories.
- Lint failed with 11 inherited ThemeDetail unused-disable errors and zero
  warnings. Retained baseline has those same errors; this is no new lint
  regression, **not** a clean lint pass.
- Real compiled Nest/Fastify and disposable synthetic PostgreSQL browser QA
  exercised cold migrated routes without SQLite/WASM requests, row 101,
  all five populated pools and ever-winner exclusions, regional fallback/dedup,
  details/nominations, keyboard/mobile-width navigation/HLTB, hide/unhide/reroll,
  persistence/defaults, transport-failure Retry and late modal ownership.
  Explicit synthetic latency and browser transport abort were used for fault
  scenarios; GraphQL integration response bodies were not mocked.
- Entering a legacy Themes route subsequently loaded SQLite successfully.
  Owned rehearsal services were cleaned up; no user-origin storage was cleared.
- Browser rehearsal inherited `NODE_ENV=test`; it is not production-mode proof.
  Physical devices, Safari/PWA, artwork-service availability, production access,
  deployment and full SQLite retirement remain unverified/outside this scope.
  Known ReactSlider/React act/Router and bundle warnings remain disclosed.

Technical acceptance is scoped to these routes. Human PR merge and final
production cutover remain separate gates. Raw review/QA receipts and approval
provenance are retained privately, not published in this repository.
