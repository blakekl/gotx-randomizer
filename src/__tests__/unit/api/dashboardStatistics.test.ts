import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadStatistic, Statistic } from '../../../api/operations';

const http = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubEnv('VITE_GRAPHQL_ENDPOINT', 'https://api.example.test/graphql');
  vi.stubGlobal('fetch', http);
  http.mockReset();
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const mappings: [Statistic, string, string, string, string][] = [
  ['mostCompletedGames', 'mostCompletedGames', 'title', 'completions', ''],
  ['mostCompletedGotmGames', 'mostCompletedGames', 'title', 'completions', 'gotm'],
  ['mostCompletedGotyGames', 'mostCompletedGames', 'title', 'completions', 'goty'],
  ['mostCompletedRetrobitGames', 'mostCompletedGames', 'title', 'completions', 'retro'],
  ['mostCompletedRetrobitYearGames', 'mostCompletedGames', 'title', 'completions', 'gotwoty'],
  ['mostCompletedRpgGames', 'mostCompletedGames', 'title', 'completions', 'rpg'],
  ['newestCompletions', 'newestCompletions', 'title', 'completions', ''],
  ['newestGotmCompletions', 'newestCompletions', 'title', 'completions', 'gotm'],
  ['newestGotwotyCompletions', 'newestCompletions', 'title', 'completions', 'gotwoty'],
  ['newestGotyCompletions', 'newestCompletions', 'title', 'completions', 'goty'],
  ['newestRetrobitCompletions', 'newestCompletions', 'title', 'completions', 'retro'],
  ['newestRpgCompletions', 'newestCompletions', 'title', 'completions', 'rpg'],
  ['totalNomsBeforeWinByGame', 'totalNomsBeforeWinByGame', 'title', 'total', ''],
  ['topNominationWinsByUser', 'topNominationWinsByUser', 'name', 'wins', ''],
  ['mostNominatedGames', 'mostNominatedGames', 'title', 'total', ''],
  ['mostNominatedLosers', 'mostNominatedGames', 'title', 'total', 'losers'],
  ['avgTimeToBeatByMonth', 'avgTimeToBeatByMonth', 'theme', 'value', ''],
  ['totalTimeToBeatByMonth', 'totalTimeToBeatByMonth', 'theme', 'value', ''],
  ['longestMonthsByAvgTimeToBeat', 'longestMonthsByAvgTimeToBeat', 'theme', 'value', ''],
  ['shortestMonthsByAvgTimeToBeat', 'shortestMonthsByAvgTimeToBeat', 'theme', 'value', ''],
  ['mostNominatedGamesByUser', 'mostNominatedGamesByUser', 'name', 'nominations', ''],
  ['nominationSuccessPercentByUser', 'nominationSuccessPercentByUser', 'name', 'successRate', ''],
];
for (const [key, field, label, value, filter] of mappings) {
  it(`preserves ordered values beyond 100 rows and the ${key} filter`, async () => {
    const expected = Array.from({ length: 101 }, (_, index) => ({ label: `Row ${index}`, value: index + 0.5 }));
    http.mockImplementation(async (_url, init) => {
      const { query, variables } = JSON.parse(init?.body as string);
      expect(query).toContain(`${field}(limit: $limit, offset: $offset`);
      if (filter === 'losers') expect(query).toContain('losersOnly: true');
      else if (filter) expect(query).toContain(`nominationType: "${filter}"`);
      else expect(query).not.toMatch(/nominationType:|losersOnly:/);
      expect(variables.limit).toBe(100);
      return new Response(JSON.stringify({ data: { [field]: expected.slice(variables.offset, variables.offset + variables.limit).map((row) => ({ [label]: row.label, [value]: row.value })) } }));
    });
    expect(await loadStatistic(key, new AbortController().signal)).toEqual(expected);
    expect(http).toHaveBeenCalledTimes(2);
  });
}
