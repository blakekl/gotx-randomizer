import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadStatisticsTab, STATISTIC_TABS } from '../../../api/statistics';
import { STATISTICS } from '../../../api/operations';

const http = vi.fn<typeof fetch>();
beforeEach(() => { vi.stubEnv('VITE_GRAPHQL_ENDPOINT', 'https://api.example.test/graphql'); vi.stubGlobal('fetch', http); http.mockReset(); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
function respond(lengths: Partial<Record<keyof typeof STATISTICS, number>> = {}) {
  http.mockImplementation(async (_url, init) => {
    const { query, variables } = JSON.parse(init?.body as string);
    const data: Record<string, unknown> = {};
    for (const key of Object.keys(STATISTICS) as (keyof typeof STATISTICS)[]) {
      if (!query.includes(`${key}:`)) continue;
      const [, label, value] = STATISTICS[key];
      const offset = variables[`${key}Offset`];
      data[key] = Array.from({ length: Math.min(100, Math.max(0, (lengths[key] ?? 1) - offset)) }, (_, i) => ({ [label]: `Row ${offset + i}`, [value]: offset + i + 0.555 }));
    }
    return new Response(JSON.stringify({ data }));
  });
}
for (const tab of ['nominations', 'completions', 'ttb'] as const) {
  it(`batches exactly the ${tab} keys with original filters and numeric semantics`, async () => {
    respond();
    const result = await loadStatisticsTab(tab, new AbortController().signal);
    expect(Object.keys(result)).toEqual([...STATISTIC_TABS[tab]]);
    expect(http).toHaveBeenCalledTimes(1);
    const { query } = JSON.parse(http.mock.calls[0][1]?.body as string);
    for (const key of STATISTIC_TABS[tab]) {
      const [field, label, value, filter] = STATISTICS[key];
      expect(query).toContain(`${key}: ${field}(limit: $limit, offset: $${key}Offset`);
      expect(query).toContain(`{ ${label} ${value} }`);
      if (filter) expect(query).toContain(`nominationType: "${filter}"`);
      expect(result[key]).toEqual([{ label: 'Row 0', value: ['avgTimeToBeatByMonth', 'totalTimeToBeatByMonth'].includes(key) ? 0.56 : 0.555 }]);
    }
    if (tab === 'nominations') expect(query).toContain('losersOnly: true');
  });
}
it('continues only full series including exact-full sentinel pages without deduplicating labels', async () => {
  respond({ mostNominatedGames: 201, mostNominatedLosers: 100 });
  const result = await loadStatisticsTab('nominations', new AbortController().signal);
  expect(result.mostNominatedGames).toHaveLength(201);
  expect(result.mostNominatedLosers).toHaveLength(100);
  expect(result.mostNominatedGames?.[200]).toEqual({ label: 'Row 200', value: 200.555 });
  expect(http).toHaveBeenCalledTimes(3);
  const bodies = http.mock.calls.map(([, init]) => JSON.parse(init?.body as string));
  expect(bodies[1].variables).toEqual({ limit: 100, mostNominatedGamesOffset: 100, mostNominatedLosersOffset: 100 });
  expect(bodies[2].variables).toEqual({ limit: 100, mostNominatedGamesOffset: 200 });
});
for (const invalid of ['missing', 'null', 'row', 'oversized', 'repeat'] as const) {
  it(`rejects ${invalid} rather than returning partial success`, async () => {
    http.mockImplementation(async (_url, init) => {
      const { query } = JSON.parse(init?.body as string);
      const data: Record<string, unknown> = {};
      for (const key of STATISTIC_TABS.ttb) if (query.includes(`${key}:`)) data[key] = [];
      if (invalid === 'missing') delete data.avgTimeToBeatByMonth;
      else if (invalid === 'null') data.avgTimeToBeatByMonth = null;
      else if (invalid === 'row') data.avgTimeToBeatByMonth = [{ theme: 'A', value: '1' }];
      else data.avgTimeToBeatByMonth = Array.from({ length: invalid === 'oversized' ? 101 : 100 }, () => ({ theme: 'Same', value: 1 }));
      return new Response(JSON.stringify({ data }));
    });
    await expect(loadStatisticsTab('ttb', new AbortController().signal)).rejects.toMatchObject({ kind: ['missing', 'null', 'row'].includes(invalid) ? 'payload' : 'pagination' });
    expect(http).toHaveBeenCalledTimes(invalid === 'repeat' ? 2 : 1);
  });
}
it('preserves duplicate labels and null time values as zero', async () => {
  http.mockResolvedValue(new Response(JSON.stringify({ data: Object.fromEntries(STATISTIC_TABS.ttb.map(key => [key, [{ theme: 'Same', value: null }, { theme: 'Same', value: 1.2345 }]])) })));
  const result = await loadStatisticsTab('ttb', new AbortController().signal);
  expect(result.avgTimeToBeatByMonth).toEqual([{ label: 'Same', value: 0 }, { label: 'Same', value: 1.23 }]);
  expect(result.longestMonthsByAvgTimeToBeat?.[1].value).toBe(1.2345);
});
it('fails explicitly at the supported offset ceiling', async () => {
  http.mockImplementation(async (_url, init) => {
    const { variables } = JSON.parse(init?.body as string);
    const data = Object.fromEntries(STATISTIC_TABS.ttb.map(key => [key, key === 'avgTimeToBeatByMonth' ? Array.from({ length: 100 }, (_, i) => ({ theme: `${variables[`${key}Offset`] + i}`, value: i })) : []]));
    return new Response(JSON.stringify({ data }));
  });
  await expect(loadStatisticsTab('ttb', new AbortController().signal)).rejects.toMatchObject({ kind: 'pagination', message: 'Complete dataset exceeds supported pagination range.' });
  expect(http).toHaveBeenCalledTimes(1001);
});
