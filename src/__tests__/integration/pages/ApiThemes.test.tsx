import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CurrentThemes from '../../../pages/Themes/CurrentThemes';
import ThemeBrowser from '../../../pages/Themes/ThemeBrowser';
import ThemeDetail from '../../../pages/Themes/ThemeDetail/ThemeDetail';
import RootContext, { RootStore } from '../../../stores/RootStore';
import { createMockDbStore } from '../../test-utils/mockStores';

const http = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubEnv('VITE_GRAPHQL_ENDPOINT', 'https://api.example.test/graphql');
  vi.stubGlobal('fetch', http);
  http.mockReset();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
function renderCurrent() {
  const root = new RootStore();
  const db = { ...createMockDbStore(), getCurrentWinners: vi.fn(() => []) };
  root.dbStore = db as unknown as RootStore['dbStore'];
  render(<RootContext.Provider value={root}><MemoryRouter><CurrentThemes /></MemoryRouter></RootContext.Provider>);
  return db;
}
it('renders all current winners from the public API without querying SQLite', async () => {
  http.mockResolvedValue(new Response(JSON.stringify({ data: { currentWinners: [1, 2].map((id) => ({
    creationDate: '2026-12-01', developer: null, gameId: id, genres: ['Adventure'], imgUrl: null,
    nominationCount: 5, nominationType: 'gotm', screenscraperId: '9007199254740993', systems: ['Console'],
    themeDescription: null, themeId: 250, themeTitle: 'Public month', timeToBeat: 4,
    title: `Public winner ${id}`, year: '1995', yearCategory: 'pre 96',
  })) } })));
  const db = renderCurrent();
  expect(await screen.findByText('Public month')).toBeInTheDocument();
  expect(screen.getByText('Public winner 1')).toBeInTheDocument();
  expect(screen.getByText('Public winner 2')).toBeInTheDocument();
  expect(screen.getByText(`Date: ${new Date(2026, 11, 1).toLocaleDateString()}`)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /View Details/ })).toHaveAttribute('href', '/themes/250');
  expect(db.getCurrentWinners).not.toHaveBeenCalled();
});
it('does not show a valid empty result while current winners are pending', () => {
  http.mockImplementation(() => new Promise(() => {}));
  renderCurrent();
  expect(screen.queryByText('No Active Themes')).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toBeInTheDocument();
});
it('loads public theme history without the legacy store', async () => {
  http.mockResolvedValue(new Response(JSON.stringify({ data: { themesWithStatus: [{
    id: 250, nominationType: 'gotm', creationDate: '2026-12-01', description: 'Published description',
    displayTitle: 'Published theme', nominationCount: 12, winnerCount: 2, status: 'historical',
  }] } })));
  const root = new RootStore();
  const legacy = vi.fn(() => []);
  root.dbStore = { getThemesWithStatus: legacy } as unknown as RootStore['dbStore'];
  render(<RootContext.Provider value={root}><MemoryRouter><ThemeBrowser /></MemoryRouter></RootContext.Provider>);
  expect(await screen.findByText('Published theme')).toBeInTheDocument();
  expect(screen.getByRole('table')).toHaveTextContent(new Date(2026, 11, 1).toLocaleDateString());
  fireEvent.click(screen.getByText('Published theme'));
  expect(document.querySelector('.modal.is-active')).toHaveTextContent(new Date(2026, 11, 1).toLocaleDateString());
  expect(legacy).not.toHaveBeenCalled();
});
for (const nominationType of ['gotm', 'retro', 'rpg', 'goty', 'gotwoty']) {
  it(`loads ${nominationType} details with public game metadata`, async () => {
    http.mockImplementation(async (_url, init) => {
      const { query } = JSON.parse(init?.body as string);
      if (query.includes('themesWithStatus')) return new Response(JSON.stringify({ data: { themesWithStatus: [{
        id: 250, nominationType, creationDate: '2026-12-01', description: 'Public description',
        displayTitle: 'Detail theme', nominationCount: 1, winnerCount: 1, status: 'historical',
      }] } }));
      return new Response(JSON.stringify({ data: { themeDetailWithCategories: [{
        id: 250, nominationType, title: 'Detail theme', creationDate: '2026-12-01', description: 'Public description',
        gameId: 17, gameTitle: 'Detail winner', titleWorld: 'Detail winner', titleUsa: null, titleEu: null,
        titleJp: null, titleOther: null, developer: null, genres: ['Action'], systems: ['Console'], year: '1994',
        screenscraperId: '9007199254740993', imgUrl: null, timeToBeat: 3, nominationDescription: 'Award',
        userName: 'Public member', winner: true, yearCategory: 'pre 96',
      }] } }));
    });
    const root = new RootStore();
    root.dbStore = { getThemeDetailWithCategories: vi.fn(() => ({ theme: null, nominations: [] })) } as unknown as RootStore['dbStore'];
    render(<RootContext.Provider value={root}><MemoryRouter initialEntries={['/themes/250']}><Routes>
      <Route path="/themes/:themeId" element={<ThemeDetail />} /><Route path="/404" element={<p>Not found</p>} />
    </Routes></MemoryRouter></RootContext.Provider>);
    expect(await screen.findByRole('heading', { name: 'Detail theme' })).toBeInTheDocument();
    expect(screen.getAllByText('Detail winner').length).toBeGreaterThan(0);
  });
}
