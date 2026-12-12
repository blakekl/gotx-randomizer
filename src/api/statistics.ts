import { ApiError, requestGraphql } from './client';
import { parseStatisticRow, Statistic, STATISTICS } from './operations';

export const STATISTIC_TABS = {
  nominations: ['totalNomsBeforeWinByGame', 'mostNominatedGames', 'mostNominatedLosers', 'mostNominatedGamesByUser', 'topNominationWinsByUser', 'nominationSuccessPercentByUser'],
  completions: ['mostCompletedGames', 'mostCompletedGotmGames', 'mostCompletedGotyGames', 'newestGotmCompletions', 'newestRpgCompletions', 'newestGotwotyCompletions', 'mostCompletedRetrobitGames', 'mostCompletedRetrobitYearGames', 'mostCompletedRpgGames', 'newestCompletions', 'newestRetrobitCompletions', 'newestGotyCompletions'],
  ttb: ['longestMonthsByAvgTimeToBeat', 'avgTimeToBeatByMonth', 'shortestMonthsByAvgTimeToBeat', 'totalTimeToBeatByMonth'],
} as const satisfies Record<string, readonly Statistic[]>;
export type StatisticsTab = keyof typeof STATISTIC_TABS;
export type StatisticsData = Partial<Record<Statistic, { label: string; value: number }[]>>;
const PAGE_SIZE = 100;
const MAX_OFFSET = 100000;

// Each round includes only unfinished series. Results become visible atomically,
// after every series has reached its short page (including empty sentinels).
export async function loadStatisticsTab(tab: StatisticsTab, signal: AbortSignal): Promise<StatisticsData> {
  const result: StatisticsData = {};
  let pending: Statistic[] = [...STATISTIC_TABS[tab]];
  const seen = new Map<Statistic, Set<string>>();
  for (const key of pending) { result[key] = []; seen.set(key, new Set()); }
  for (let offset = 0; offset <= MAX_OFFSET; offset += PAGE_SIZE) {
    const variables: Record<string, number> = { limit: PAGE_SIZE };
    const declarations = ['$limit: Int!'];
    const fields = pending.map(key => {
      const [field, label, value, nominationType] = STATISTICS[key];
      variables[`${key}Offset`] = offset;
      declarations.push(`$${key}Offset: Int!`);
      const filter = nominationType ? `, nominationType: "${nominationType}"` : key === 'mostNominatedLosers' ? ', losersOnly: true' : '';
      return `${key}: ${field}(limit: $limit, offset: $${key}Offset${filter}) { ${label} ${value} }`;
    });
    const data = await requestGraphql(`query StatisticsTab(${declarations.join(', ')}) { ${fields.join('\n')} }`, variables, signal);
    const next: Statistic[] = [];
    for (const key of pending) {
      const raw = data[key];
      if (!Array.isArray(raw)) throw new ApiError('payload', 'API data does not match the operation contract.');
      if (raw.length > PAGE_SIZE) throw new ApiError('pagination', 'API page exceeded the requested limit.');
      const page = Array.from(raw, input => parseStatisticRow(key, input));
      if (page.length === PAGE_SIZE) {
        const signature = JSON.stringify(raw);
        const pages = seen.get(key)!;
        if (pages.has(signature)) throw new ApiError('pagination', 'API pagination did not progress.');
        pages.add(signature);
        next.push(key);
      }
      result[key]!.push(...page);
    }
    if (!next.length) return result;
    pending = next;
  }
  throw new ApiError('pagination', 'Complete dataset exceeds supported pagination range.');
}
