import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { autorun } from 'mobx';
import { RootStore } from '../../../stores/RootStore';
import { requestGraphql } from '../../../api/client';

const endpoint = 'https://api.example.test/graphql';
const winner = (gameId = 1) => ({
  creationDate: '2026-01-01', developer: null, gameId,
  genres: ['RPG', 'Adventure'], imgUrl: null, nominationCount: 2,
  nominationType: 'gotm', screenscraperId: '9007199254740993',
  systems: ['SNES', 'PC'], themeDescription: null, themeId: 10,
  themeTitle: 'Synthetic theme', timeToBeat: 12, title: 'Synthetic winner',
  year: null, yearCategory: 'all',
});
const game = (id = 1) => ({
  id, title: 'World title', titleUsa: 'US title', titleEu: 'EU title',
  titleJp: '日本語', titleWorld: 'World title', titleOther: null,
  developer: null, genres: [], systems: null, year: '1995',
  imgUrl: null, timeToBeat: null, screenscraperId: null,
  igdbId: '9007199254740995',
});
const reply = (data: unknown) => new Response(JSON.stringify({ data }));
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
const http = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv('VITE_GRAPHQL_ENDPOINT', endpoint);
  vi.stubGlobal('fetch', http);
  http.mockReset();
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('RootStore asynchronous API features', () => {
  it('constructs an idle wired feature without network or settings writes', () => {
    const writes = vi.spyOn(localStorage, 'setItem');
    const previousWrites = writes.mock.calls.length;
    const root = new RootStore();
    expect(root.apiStore).toBeDefined();
    expect(root.apiStore.currentWinners.status).toBe('idle');
    expect(http).not.toHaveBeenCalled();
    expect(writes).toHaveBeenCalledTimes(previousWrites);
  });

  it('publishes observable loading then complete typed success over native fetch', async () => {
    const pending = deferred<Response>();
    http.mockReturnValueOnce(pending.promise);
    const store = new RootStore().apiStore.currentWinners;
    const states: string[] = [];
    const stop = autorun(() => { states.push(store.status); });
    try {
      const load = store.load();
      expect(store.status).toBe('loading');
      pending.resolve(reply({ currentWinners: [winner()] }));
      await load;
      expect(store.status).toBe('success');
      expect(store.data).toEqual([winner()]);
      expect(states).toEqual(['idle', 'loading', 'success']);
      const [url, init] = http.mock.calls[0];
      expect(url).toBe(endpoint);
      expect(init).toMatchObject({ method: 'POST', credentials: 'omit' });
      expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json');
      const body = JSON.parse(init?.body as string);
      expect(body.variables).toEqual({ limit: 100, offset: 0 });
      expect(body.query).toContain('currentWinners(limit: $limit, offset: $offset)');
      expect(body.query).not.toContain('titleUsa'); // not exposed on CurrentWinner
    } finally { stop(); }
  });

  it('distinguishes an empty successful collection', async () => {
    http.mockResolvedValueOnce(reply({ currentWinners: [] }));
    const store = new RootStore().apiStore.currentWinners;
    await store.load();
    expect(store.status).toBe('empty');
    expect(store.data).toEqual([]);
    expect(store.error).toBeNull();
  });

  it.each([undefined, '', 'relative/graphql', 'ftp://example.test/graphql', 'https://user:pass@example.test/graphql'])('rejects invalid endpoint %s without HTTP', async (value) => {
    vi.stubEnv('VITE_GRAPHQL_ENDPOINT', value);
    const store = new RootStore().apiStore.currentWinners;
    await store.load();
    expect(store.status).toBe('error');
    expect(store.error?.kind).toBe('configuration');
    expect(http).not.toHaveBeenCalled();
  });

  it.each([
    ['http', () => Promise.resolve(new Response('unavailable', { status: 503 }))],
    ['network', () => Promise.reject(new TypeError('offline'))],
    ['json', () => Promise.resolve(new Response('{'))],
    ['graphql', () => Promise.resolve(new Response(JSON.stringify({ errors: [{ message: 'Failure' }] })))],
    ['graphql', () => Promise.resolve(new Response(JSON.stringify({ data: { currentWinners: [] }, errors: [{ message: 'Partial failure' }] })))],
    ['payload', () => Promise.resolve(reply({ currentWinners: null }))],
    ['payload', () => Promise.resolve(reply({ currentWinners: [{ ...winner(), screenscraperId: 9007199254740992 }] }))],
    ['payload', () => Promise.resolve(reply({ currentWinners: [{ ...winner(), systems: ['SNES', null] }] }))],
    ['payload', () => Promise.resolve(reply({ currentWinners: [{ ...winner(), themeTitle: undefined }] }))],
    ['payload', () => Promise.resolve(new Response(JSON.stringify({ errors: 'invalid', data: { currentWinners: [] } })))],
  ] as const)('exposes %s failure rather than empty or partial success', async (kind, response) => {
    http.mockImplementationOnce(response);
    const store = new RootStore().apiStore.currentWinners;
    await store.load();
    expect(store.status).toBe('error');
    expect(store.error?.kind).toBe(kind);
    expect(store.data).toBeNull();
  });

  it('retries through HTTP after failure and clears previous error', async () => {
    http.mockRejectedValueOnce(new TypeError('offline'));
    const store = new RootStore().apiStore.currentWinners;
    await store.load();
    expect(store.status).toBe('error');
    const pending = deferred<Response>();
    http.mockReturnValueOnce(pending.promise);
    const retry = store.retry();
    expect(store.status).toBe('loading');
    expect(store.error).toBeNull();
    pending.resolve(reply({ currentWinners: [winner()] }));
    await retry;
    expect(store.status).toBe('success');
    expect(http).toHaveBeenCalledTimes(2);
  });

  it('coalesces concurrent loads of the same feature into one owned request', async () => {
    const pending = deferred<Response>();
    http.mockReturnValueOnce(pending.promise);
    const store = new RootStore().apiStore.currentWinners;
    const first = store.load();
    const second = store.load();
    expect(second).toBe(first);
    expect(http).toHaveBeenCalledTimes(1);
    pending.resolve(reply({ currentWinners: [] }));
    await Promise.all([first, second]);
    expect(store.status).toBe('empty');
  });

  it('cancels the owned request and ignores its late success after a new load', async () => {
    const old = deferred<Response>();
    http.mockReturnValueOnce(old.promise);
    const store = new RootStore().apiStore.currentWinners;
    const first = store.load();
    const signal = http.mock.calls[0][1]?.signal;
    store.cancel();
    expect(signal?.aborted).toBe(true);
    expect(store.status).toBe('idle');
    http.mockResolvedValueOnce(reply({ currentWinners: [winner(2)] }));
    await store.load();
    old.resolve(reply({ currentWinners: [winner(1)] }));
    await first;
    expect(store.data?.[0].gameId).toBe(2);
    expect(store.status).toBe('success');
  });

  it('disposes all features, aborts work and prevents future requests', async () => {
    const pending = deferred<Response>();
    http.mockReturnValueOnce(pending.promise);
    const api = new RootStore().apiStore;
    const work = api.currentWinners.load();
    const signal = http.mock.calls[0][1]?.signal;
    api.dispose();
    expect(signal?.aborted).toBe(true);
    pending.reject(new DOMException('Aborted', 'AbortError'));
    await work;
    await api.currentWinners.load();
    expect(api.currentWinners.status).toBe('idle');
    expect(http).toHaveBeenCalledTimes(1);
  });

  it('aggregates all pages beyond the default first hundred without fanout', async () => {
    const first = Array.from({ length: 100 }, (_, i) => winner(i + 1));
    http.mockResolvedValueOnce(reply({ currentWinners: first }))
      .mockResolvedValueOnce(reply({ currentWinners: [winner(101)] }));
    const store = new RootStore().apiStore.currentWinners;
    await store.load();
    expect(store.status).toBe('success');
    expect(store.data).toHaveLength(101);
    expect(http.mock.calls.map(([, init]) => JSON.parse(init?.body as string).variables))
      .toEqual([{ limit: 100, offset: 0 }, { limit: 100, offset: 100 }]);
  });

  it('requests a terminal empty page after an exact full page', async () => {
    http.mockResolvedValueOnce(reply({ currentWinners: Array.from({ length: 100 }, (_, i) => winner(i)) }))
      .mockResolvedValueOnce(reply({ currentWinners: [] }));
    const store = new RootStore().apiStore.currentWinners;
    await store.load();
    expect(store.status).toBe('success');
    expect(store.data).toHaveLength(100);
    expect(http).toHaveBeenCalledTimes(2);
  });

  it('refuses a repeated full page instead of silently truncating', async () => {
    const page = Array.from({ length: 100 }, (_, i) => winner(i));
    http.mockImplementation(() => Promise.resolve(reply({ currentWinners: page })));
    const store = new RootStore().apiStore.currentWinners;
    await store.load();
    expect(store.status).toBe('error');
    expect(store.error?.kind).toBe('pagination');
    expect(store.data).toBeNull();
    expect(http).toHaveBeenCalledTimes(2);
  });

  it('rejects oversized pages', async () => {
    http.mockResolvedValueOnce(reply({ currentWinners: Array.from({ length: 101 }, (_, i) => winner(i)) }));
    const store = new RootStore().apiStore.currentWinners;
    await store.load();
    expect(store.error?.kind).toBe('pagination');
    expect(store.status).toBe('error');
  });

  it('fails explicitly at the backend offset ceiling on endless advancing pages', async () => {
    http.mockImplementation((_url, init) => {
      const { offset } = JSON.parse(init?.body as string).variables;
      return Promise.resolve(reply({ currentWinners: Array.from({ length: 100 }, (_, i) => winner(offset + i)) }));
    });
    const store = new RootStore().apiStore.currentWinners;
    await store.load();
    expect(store.status).toBe('error');
    expect(store.error?.kind).toBe('pagination');
    expect(store.data).toBeNull();
    expect(http).toHaveBeenCalledTimes(1001);
    expect(JSON.parse(http.mock.lastCall?.[1]?.body as string).variables.offset).toBe(100000);
  });

  it('does not publish earlier pages if a later page fails', async () => {
    http.mockResolvedValueOnce(reply({ currentWinners: Array.from({ length: 100 }, (_, i) => winner(i)) }))
      .mockRejectedValueOnce(new TypeError('offline'));
    const store = new RootStore().apiStore.currentWinners;
    await store.load();
    expect(store.status).toBe('error');
    expect(store.data).toBeNull();
  });

  it('keys game navigation, preserves regional titles and ignores stale errors', async () => {
    const old = deferred<Response>();
    http.mockReturnValueOnce(old.promise);
    const store = new RootStore().apiStore.game;
    const first = store.load(1);
    const signal = http.mock.calls[0][1]?.signal;
    http.mockResolvedValueOnce(reply({ game: game(2) }));
    await store.load(2);
    expect(signal?.aborted).toBe(true);
    old.reject(new TypeError('late failure'));
    await first;
    expect(store.status).toBe('success');
    expect(store.data).toEqual(game(2));
    expect(store.error).toBeNull();
    expect(JSON.parse(http.mock.calls[1][1]?.body as string).variables).toEqual({ id: 2 });
  });

  it('coalesces only identical game keys and retries the latest key', async () => {
    const pending = deferred<Response>();
    http.mockReturnValueOnce(pending.promise);
    const store = new RootStore().apiStore.game;
    const first = store.load(4);
    expect(store.load(4)).toBe(first);
    pending.resolve(new Response('', { status: 500 }));
    await first;
    http.mockResolvedValueOnce(reply({ game: game(4) }));
    await store.retry();
    expect(store.data?.id).toBe(4);
    expect(http).toHaveBeenCalledTimes(2);
  });

  it('maps a missing game to empty, never to a synthetic numeric ID', async () => {
    http.mockResolvedValueOnce(reply({ game: null }));
    const store = new RootStore().apiStore.game;
    await store.load(5);
    expect(store.status).toBe('empty');
    expect(store.data).toBeNull();
  });

  it.each([0, -1, 1.5, NaN, Infinity, 2147483648])('rejects invalid game key %s before HTTP', async (id) => {
    const store = new RootStore().apiStore.game;
    await store.load(id);
    expect(store.status).toBe('error');
    expect(store.error?.kind).toBe('input');
    expect(http).not.toHaveBeenCalled();
  });

  it('rejects malformed game fields instead of coercing external IDs', async () => {
    http.mockResolvedValueOnce(reply({ game: { ...game(), igdbId: 123 } }));
    const store = new RootStore().apiStore.game;
    await store.load(1);
    expect(store.status).toBe('error');
    expect(store.error?.kind).toBe('payload');
    expect(store.data).toBeNull();
  });

  it('does not start another page when cancelled during response consumption', async () => {
    const body = deferred<unknown>();
    const response = reply({});
    const consume = vi.spyOn(response, 'json').mockReturnValueOnce(body.promise);
    http.mockResolvedValueOnce(response);
    const store = new RootStore().apiStore.currentWinners;
    const work = store.load();
    await vi.waitFor(() => expect(consume).toHaveBeenCalledOnce());
    store.cancel();
    body.resolve({ data: { currentWinners: Array.from({ length: 100 }, (_, i) => winner(i)) } });
    await work;
    expect(store.status).toBe('idle');
    expect(store.data).toBeNull();
    expect(http).toHaveBeenCalledOnce();
  });

  it('does not share cancellation ownership across roots or features', async () => {
    const winners = deferred<Response>();
    const otherRoot = deferred<Response>();
    const detail = deferred<Response>();
    http.mockReturnValueOnce(winners.promise).mockReturnValueOnce(otherRoot.promise).mockReturnValueOnce(detail.promise);
    const first = new RootStore().apiStore;
    const second = new RootStore().apiStore;
    const work = [first.currentWinners.load(), second.currentWinners.load(), first.game.load(1)];
    first.currentWinners.cancel();
    expect(http.mock.calls.map(([, init]) => init?.signal?.aborted)).toEqual([true, false, false]);
    winners.resolve(reply({ currentWinners: [winner()] }));
    otherRoot.resolve(reply({ currentWinners: [winner(2)] }));
    detail.resolve(reply({ game: game() }));
    await Promise.all(work);
    expect(first.currentWinners.status).toBe('idle');
    expect(second.currentWinners.status).toBe('success');
    expect(first.game.status).toBe('success');
  });

  it('leaves fractional values and complete arrays untouched in shared transport', async () => {
    const data = { representativeFloat: 12.375, values: Array.from({ length: 150 }, (_, i) => i) };
    http.mockResolvedValueOnce(reply(data));
    expect(await requestGraphql('query Example { representativeFloat }', {}, new AbortController().signal)).toEqual(data);
  });
});
