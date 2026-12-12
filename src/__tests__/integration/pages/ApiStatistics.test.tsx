import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Statistics from '../../../pages/Statistics/Statistics';
import RootContext, { RootStore } from '../../../stores/RootStore';
import { createMockDbStore } from '../../test-utils/mockStores';

vi.mock('../../../pages/Statistics/Chart', () => ({ default: ({ title, data }: { title: string; data: { label: string; value: number }[] }) => <section aria-label={title}>{data.map((row, index) => <p key={index}>{row.label}: {row.value}</p>)}</section> }));
const http = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubEnv('VITE_GRAPHQL_ENDPOINT', 'https://api.example.test/graphql');
  vi.stubGlobal('fetch', http);
  http.mockReset();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
for (const [tab, field, row, expected] of [
  ['nominations', 'mostNominatedGames', { title: 'Nomination control', total: 17 }, 'Nomination control: 17'],
  ['completions', 'mostCompletedGames', { title: 'Completion control', completions: 9 }, 'Completion control: 9'],
  ['ttb', 'avgTimeToBeatByMonth', { theme: 'Month control', value: 3.125 }, 'Month control: 3.13'],
] as const) {
  it(`loads ${tab} chart values from its matching public operation`, async () => {
    http.mockImplementation(async (_url, init) => {
      const { query } = JSON.parse(init?.body as string);
      const data: Record<string, unknown> = {};
      for (const match of query.matchAll(/(\w+):\s*(\w+)\(([^)]*)\)/g)) {
        const [, alias, operation, args] = match;
        data[alias] = operation === field && !args.includes('nominationType:') && !args.includes('losersOnly:') ? [row] : [];
      }
      return new Response(JSON.stringify({ data }));
    });
    const root = new RootStore();
    root.dbStore = createMockDbStore() as RootStore['dbStore'];
    render(<RootContext.Provider value={root}><MemoryRouter initialEntries={[`/stats?tab=${tab}`]}><Statistics /></MemoryRouter></RootContext.Provider>);
    expect(await screen.findByText(expected)).toBeInTheDocument();
  });
}
