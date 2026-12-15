import React, { ReactElement } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { vi } from 'vitest';
import type { PresentationRecords } from '../__tests__/test-utils/presentationRecords';
import SettingsStore from '../stores/SettingsStore';

// Import the actual RootStore context
import rootStoreContext from '../stores/RootStore';

// Create mock store context using RootStore pattern
const createMockStoreContext = (
  overrides: {
    dbStore?: Partial<PresentationRecords>;
    settingsStore?: Partial<SettingsStore>;
  } = {},
) => {
  const mockDbStore = {
    allGames: {
      gotmRunnerUp: [],
      gotmWinners: [],
      retrobits: [],
      rpgRunnerUp: [],
      rpgWinners: [],
      mostCompletedGames: [],
      mostCompletedGotmGames: [],
      mostCompletedGotyGames: [],
      mostCompletedRetrobitGames: [],
      mostCompletedRetrobitYearGames: [],
      mostCompletedRpgGames: [],
      newestCompletions: [],
      newestRetrobitCompletions: [],
      newestGotmCompletions: [],
      newestRpgCompletions: [],
      newestGotyCompletions: [],
      newestGotwotyCompletions: [],
      totalNomsBeforeWinByGame: [],
      avgNominationsBeforeWin: [],
      topNominationWinsByUser: [],
      mostNominatedGames: [],
      mostNominatedLoserGames: [],
      avgTimeToBeatByMonth: [],
      totalTimeToBeatByMonth: [],
      longestMonthsByAvgTimeToBeat: [],
      shortestMonthsByAvgTimeToBeat: [],
      mostNominatedGamesByUser: [],
      nominationSuccessPercentByUser: [],
      games: [],
      filteredGames: [],
      searchTerm: '',
      selectedGenre: '',
      selectedSystem: '',
      currentPage: 1,
      gamesPerPage: 10,
      totalPages: 1,
      isLoading: false,
      error: null,
      setSearchTerm: vi.fn(),
      setSelectedGenre: vi.fn(),
      setSelectedSystem: vi.fn(),
      setCurrentPage: vi.fn(),
      setGamesPerPage: vi.fn(),
      loadGames: vi.fn(),
      clearFilters: vi.fn(),
    },
    emptyGame: {
      id: 0,
      title_usa: '',
      year: 0,
      system: '',
      developer: '',
      genre: '',
      img_url: '',
      screenscraper_id: 0,
      created_at: '',
      updated_at: '',
    },
    setAllGames: vi.fn(),
    getMostCompletedGames: vi.fn(),
    getMostCompletedGotmGames: vi.fn(),
    getMostCompletedGotyGames: vi.fn(),
    getMostCompletedRetrobitGames: vi.fn(),
    getMostCompletedRetrobitYearGames: vi.fn(),
    getMostCompletedRpgGames: vi.fn(),
    getNewestCompletions: vi.fn(),
    getNewestRetrobitCompletions: vi.fn(),
    getNewestGotmCompletions: vi.fn(),
    getNewestRpgCompletions: vi.fn(),
    getNewestGotyCompletions: vi.fn(),
    getNewestGotwotyCompletions: vi.fn(),
    getTotalNominationsBeforeWinByGame: vi.fn(),
    getAvgNominationsBeforeWin: vi.fn(),
    getTopNominationWinsByUser: vi.fn(),
    getMostNominatedGames: vi.fn(),
    getMostNominatedLoserGames: vi.fn(),
    getAvgTimeToBeatByMonth: vi.fn(),
    getTotalTimeToBeatByMonth: vi.fn(),
    getLongestMonthsByAvgTimeToBeat: vi.fn(),
    getShortestMonthsByAvgTimeToBeat: vi.fn(),
    getMostNominatedGamesByUser: vi.fn(),
    getNominationSuccessPercentByUser: vi.fn(),
    getGotmRunnerup: vi.fn(),
    getGotmWinners: vi.fn(),
    getRetrobits: vi.fn(),
    getRpgRunnerup: vi.fn(),
    getRpgWinners: vi.fn(),
    getNominationsByGameId: vi.fn(),
    getNominationsByUserId: vi.fn(),
    getCompletionsByUserId: vi.fn(),
    getGameById: vi.fn(),
    // Theme browser methods
    getThemesWithStatus: vi.fn(() => []),
    getCurrentWinners: vi.fn(() => []),
    getThemeDetailWithCategories: vi.fn(() => ({
      theme: null,
      nominations: [],
    })),
    getGotyThemesByYear: vi.fn(() => []),
    getGotyThemesForYear: vi.fn(() => []),
    getThemeWinners: vi.fn(() => []),
    ...overrides.dbStore,
  } as any; // Use 'as any' to bypass strict typing for mock

  const mockSettingsStore = {
    HIDDEN_KEY: 'hidden_games',
    hiddenGames: [],
    hideGame: vi.fn(),
    showGame: vi.fn(),
    isGameHidden: vi.fn(),
    clearHiddenGames: vi.fn(),
    getHiddenGames: vi.fn(),
    // Settings component properties
    hltbFilter: [0, Number.MAX_SAFE_INTEGER],
    hltbMax: Number.MAX_SAFE_INTEGER,
    hltbMin: 0,
    myUserName: '',
    includeGotmRunnerUp: true,
    includeGotmWinners: true,
    includeHiddenGames: false,
    includeRetrobits: true,
    includeRpgRunnerUp: true,
    includeRpgWinners: true,
    // Toggle methods
    toggleGotmRunnerUp: vi.fn(),
    toggleGotmWinners: vi.fn(),
    toggleHiddenGame: vi.fn(),
    toggleHiddenGames: vi.fn(),
    toggleRetrobits: vi.fn(),
    toggleRpgRunnerUp: vi.fn(),
    toggleRpgWinners: vi.fn(),
    setHltbFilter: vi.fn(),
    setHltbMax: vi.fn(),
    setHltbMin: vi.fn(),
    setMyUserName: vi.fn(),
    ...overrides.settingsStore,
  } as any; // Use 'as any' to bypass strict typing for mock

  // Create a mock RootStore instance that matches the new pattern
  const mockRootStoreInstance = {
    dbStore: mockDbStore,
    settingsStore: mockSettingsStore,
  } as any; // Use 'as any' to bypass strict typing for mock

  return mockRootStoreInstance;
};

// Custom render function that includes providers
const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'> & {
    initialEntries?: string[];
    storeOverrides?: {
      dbStore?: Partial<PresentationRecords>;
      settingsStore?: Partial<SettingsStore>;
    };
  },
) => {
  const {
    initialEntries = ['/'],
    storeOverrides = {},
    ...renderOptions
  } = options || {};

  const mockContext = createMockStoreContext(storeOverrides);

  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <BrowserRouter>
      <rootStoreContext.Provider value={mockContext}>
        {children}
      </rootStoreContext.Provider>
    </BrowserRouter>
  );

  return render(ui, { wrapper: Wrapper, ...renderOptions });
};

// Re-export everything
export * from '@testing-library/react';
export { customRender as render };
export { createMockStoreContext };
