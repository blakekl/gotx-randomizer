import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { GAME_POOLS, loadGamePools, loadGameNominations } from '../../../api/operations';

const game = (id: number) => ({ id, title: `Game ${id}`, titleUsa: null, titleEu: 'Regional', titleJp: null, titleWorld: null, titleOther: null, developer: null, genres: ['RPG'], systems: ['SNES'], year: null, imgUrl: null, timeToBeat: null, screenscraperId: '9007199254740993', igdbId: null });
const nomination = (gameId: number) => ({ gameId, title: null, userName: null, date: null, gameDescription: null, themeTitle: null, themeDescription: null, nominationType: 'gotm', winner: false });
const http = vi.fn<typeof fetch>();
const signal = () => new AbortController().signal;
const reply = (data: unknown) => new Response(JSON.stringify({ data }));
beforeEach(() => { vi.stubEnv('VITE_GRAPHQL_ENDPOINT', 'https://api.example.test/graphql'); vi.stubGlobal('fetch', http); http.mockReset(); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it('fully paginates selected pools and deduplicates by game identity without losing exact IDs or nulls', async () => {
  http.mockResolvedValueOnce(reply({ gamesByNomination: Array.from({ length: 100 }, (_, i) => game(i + 1)) }))
    .mockResolvedValueOnce(reply({ gamesByNomination: [game(101)] }))
    .mockResolvedValueOnce(reply({ gamesByNomination: [game(1), game(102)] }));
  const result = await loadGamePools('gotmRunnerUp,rpgWinners', signal());
  expect(result).toHaveLength(102);
  expect(result[0]).toEqual(game(1));
  expect(http.mock.calls.map(([, init]) => JSON.parse(init?.body as string).variables)).toEqual([
    { nominationType: 'gotm', winner: false, offset: 0, limit: 100 },
    { nominationType: 'gotm', winner: false, offset: 100, limit: 100 },
    { nominationType: 'rpg', winner: true, offset: 0, limit: 100 },
  ]);
});
it('uses only approved pool scopes including unrestricted retro', async () => {
  http.mockImplementation(async () => reply({ gamesByNomination: [] }));
  await loadGamePools(Object.keys(GAME_POOLS).join(','), signal());
  expect(http.mock.calls.map(([, init]) => JSON.parse(init?.body as string).variables)).toEqual(Object.values(GAME_POOLS).map((scope) => ({ ...scope, limit: 100, offset: 0 })));
});
it('does not request a database-wide collection for no selected pools', async () => {
  expect(await loadGamePools('', signal())).toEqual([]);
  expect(http).not.toHaveBeenCalled();
});
it.each(['repeat', 'oversize', 'malformed', 'partial', 'later outage'] as const)('rejects %s pool responses instead of publishing a truncated pool', async (scenario) => {
  const full = Array.from({ length: 100 }, (_, i) => game(i + 1));
  if (scenario === 'repeat') http.mockImplementation(async () => reply({ gamesByNomination: full }));
  if (scenario === 'oversize') http.mockResolvedValueOnce(reply({ gamesByNomination: [...full, game(101)] }));
  if (scenario === 'malformed') http.mockResolvedValueOnce(reply({ gamesByNomination: [{ ...game(1), screenscraperId: 123 }] }));
  if (scenario === 'partial') http.mockResolvedValueOnce(new Response(JSON.stringify({ data: { gamesByNomination: [] }, errors: [{ message: 'failure' }] })));
  if (scenario === 'later outage') http.mockResolvedValueOnce(reply({ gamesByNomination: full })).mockRejectedValueOnce(new TypeError('offline'));
  await expect(loadGamePools('gotmWinners', signal())).rejects.toBeDefined();
});
it('paginates nominations without game-based deduplication of separate nominations', async () => {
  const full = Array.from({ length: 100 }, () => nomination(1));
  http.mockResolvedValueOnce(reply({ nominationDataByGameId: full })).mockResolvedValueOnce(reply({ nominationDataByGameId: [nomination(1)] }));
  expect(await loadGameNominations(1, signal())).toHaveLength(101);
  expect(JSON.parse(http.mock.lastCall?.[1]?.body as string).variables).toEqual({ gameId: 1, limit: 100, offset: 100 });
});
it('rejects malformed nomination booleans', async () => {
  http.mockResolvedValueOnce(reply({ nominationDataByGameId: [{ ...nomination(1), winner: 0 }] }));
  await expect(loadGameNominations(1, signal())).rejects.toMatchObject({ kind: 'payload' });
});
