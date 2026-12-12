import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { render as renderView } from '../../../test-utils/test-utils';
import { loadThemeDetail } from '../../../api/operations';
import ThemeDetail from '../../../pages/Themes/ThemeDetail/ThemeDetail';
import { NominationType } from '../../../models/game';

vi.mock('../../../api/operations', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../../api/operations')>(), loadThemeDetail: vi.fn(),
}));

// Preserve presentation scenarios at the asynchronous API seam, not SQLite.
const render = (view: React.ReactElement, options: { storeOverrides: { dbStore: { getThemeDetailWithCategories: () => typeof mockThemeData | { theme: null; nominations: never[] } } } }) => {
  const data = options.storeOverrides.dbStore.getThemeDetailWithCategories();
  vi.mocked(loadThemeDetail).mockResolvedValue(data.theme ? {
    theme: { ...data.theme, winnerCount: 1 },
    nominations: [{ description: 'Test nomination', winner: true, yearCategory: 'pre 96', game: {
      id: 1, title: 'Test Game', titleWorld: 'Test Game', titleUsa: null, titleEu: null, titleJp: null, titleOther: null,
      year: '1995', systems: ['SNES'], genres: ['Action'], developer: 'Test Developer', imgUrl: 'test.jpg', timeToBeat: 10, screenscraperId: '123',
    } }],
  } : null);
  return renderView(view);
};

// Mock the theme detail components
vi.mock(
  '../../../pages/Themes/ThemeDetail/GotmThemeDetail/GotmThemeDetail',
  () => ({
    GotmThemeDetail: ({ nominations }: any) => (
      <div data-testid="gotm-theme-detail">
        GotM Theme Detail - {nominations.length} nominations
      </div>
    ),
  }),
);

vi.mock(
  '../../../pages/Themes/ThemeDetail/RetrobitsThemeDetail/RetrobitsThemeDetail',
  () => ({
    RetrobitsThemeDetail: ({ nominations }: any) => (
      <div data-testid="retrobit-theme-detail">
        Retrobit Theme Detail - {nominations.length} nominations
      </div>
    ),
  }),
);

vi.mock(
  '../../../pages/Themes/ThemeDetail/RpgThemeDetail/RpgThemeDetail',
  () => ({
    RpgThemeDetail: ({ nominations }: any) => (
      <div data-testid="rpg-theme-detail">
        RPG Theme Detail - {nominations.length} nominations
      </div>
    ),
  }),
);

vi.mock(
  '../../../pages/Themes/ThemeDetail/GotyThemeDetail/GotyThemeDetail',
  () => ({
    GotyThemeDetail: ({ nominations }: any) => (
      <div data-testid="goty-theme-detail">
        GotY Theme Detail - {nominations.length} nominations
      </div>
    ),
  }),
);

vi.mock(
  '../../../pages/Themes/ThemeDetail/GotwotypThemeDetail/GotwotypThemeDetail',
  () => ({
    GotwotypThemeDetail: ({ nominations }: any) => (
      <div data-testid="gotwoty-theme-detail">
        GOTWOTY Theme Detail - {nominations.length} nominations
      </div>
    ),
  }),
);

// Mock react-router-dom to avoid Router conflicts
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useParams: () => ({ themeId: '1' }),
    Navigate: ({ to }: { to: string }) => (
      <div data-testid="navigate">Redirecting to {to}</div>
    ),
  };
});

const mockThemeData = {
  theme: {
    id: 1,
    title: 'Test Theme',
    nomination_type: NominationType.GOTM,
    creation_date: '2024-01-01',
    description: 'Test theme description',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    status: 'historical' as const,
    displayTitle: 'Test Theme',
    nominationCount: 5,
    winners: [],
    categoryBreakdown: { 'pre 96': 0 },
  },
  nominations: [
    {
      id: 1,
      theme_id: 1,
      game_id: 1,
      user_id: 1,
      nomination_type: NominationType.GOTM,
      winner: true,
      description: 'Test nomination',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
      themeDescription: 'Test theme description',
      yearCategory: 'pre 96',
      game: {
        id: 1,
        title_world: 'Test Game',
        title_usa: 'Test Game USA',
        title_eu: 'Test Game EU',
        title_jap: 'Test Game JP',
        title_other: 'Test Game Other',
        year: 1995,
        system: 'SNES',
        developer: 'Test Developer',
        genre: 'Action',
        img_url: 'test.jpg',
        time_to_beat: 10,
        screenscraper_id: 123,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      },
    },
  ],
};

describe('ThemeDetail Router Component', () => {
  describe('theme type routing', () => {
    it('should render GotM theme detail for gotm type', async () => {
      const gotmThemeData = {
        ...mockThemeData,
        theme: { ...mockThemeData.theme, nomination_type: NominationType.GOTM },
      };

      render(<ThemeDetail />, {
        storeOverrides: {
          dbStore: {
            getThemeDetailWithCategories: vi.fn(() => gotmThemeData),
          },
        },
      });

      expect(await screen.findByTestId('gotm-theme-detail')).toBeInTheDocument();
      expect(
        screen.getByText('GotM Theme Detail - 1 nominations'),
      ).toBeInTheDocument();
    });

    it('should render Retrobit theme detail for retrobit type', async () => {
      const retrobitThemeData = {
        ...mockThemeData,
        theme: {
          ...mockThemeData.theme,
          nomination_type: NominationType.RETROBIT,
        },
      };

      render(<ThemeDetail />, {
        storeOverrides: {
          dbStore: {
            getThemeDetailWithCategories: vi.fn(() => retrobitThemeData),
          },
        },
      });

      expect(await screen.findByTestId('retrobit-theme-detail')).toBeInTheDocument();
      expect(
        screen.getByText('Retrobit Theme Detail - 1 nominations'),
      ).toBeInTheDocument();
    });

    it('should render RPG theme detail for rpg type', async () => {
      const rpgThemeData = {
        ...mockThemeData,
        theme: { ...mockThemeData.theme, nomination_type: NominationType.RPG },
      };

      render(<ThemeDetail />, {
        storeOverrides: {
          dbStore: {
            getThemeDetailWithCategories: vi.fn(() => rpgThemeData),
          },
        },
      });

      expect(await screen.findByTestId('rpg-theme-detail')).toBeInTheDocument();
      expect(
        screen.getByText('RPG Theme Detail - 1 nominations'),
      ).toBeInTheDocument();
    });

    it('should render GotY theme detail for goty type', async () => {
      const gotyThemeData = {
        ...mockThemeData,
        theme: { ...mockThemeData.theme, nomination_type: NominationType.GOTY },
      };

      render(<ThemeDetail />, {
        storeOverrides: {
          dbStore: {
            getThemeDetailWithCategories: vi.fn(() => gotyThemeData),
          },
        },
      });

      expect(await screen.findByTestId('goty-theme-detail')).toBeInTheDocument();
      expect(
        screen.getByText('GotY Theme Detail - 1 nominations'),
      ).toBeInTheDocument();
    });

    it('should render GOTWOTY theme detail for gotwoty type', async () => {
      const gotwotyThemeData = {
        ...mockThemeData,
        theme: {
          ...mockThemeData.theme,
          nomination_type: NominationType.GOTWOTY,
        },
      };

      render(<ThemeDetail />, {
        storeOverrides: {
          dbStore: {
            getThemeDetailWithCategories: vi.fn(() => gotwotyThemeData),
          },
        },
      });

      expect(await screen.findByTestId('gotwoty-theme-detail')).toBeInTheDocument();
      expect(
        screen.getByText('GOTWOTY Theme Detail - 1 nominations'),
      ).toBeInTheDocument();
    });
  });

  describe('theme header rendering', () => {
    it('should render theme header with theme information', async () => {
      render(<ThemeDetail />, {
        storeOverrides: {
          dbStore: {
            getThemeDetailWithCategories: vi.fn(() => mockThemeData),
          },
        },
      });

      expect(await screen.findByText('Test Theme')).toBeInTheDocument();
      expect(screen.getByText('Test theme description')).toBeInTheDocument();
    });
  });

  describe('error handling', () => {
    it('should handle missing theme data gracefully', async () => {
      render(<ThemeDetail />, {
        storeOverrides: {
          dbStore: {
            getThemeDetailWithCategories: vi.fn(() => ({
              theme: null,
              nominations: [],
            })),
          },
        },
      });

      // Should redirect when theme is null
      expect(await screen.findByTestId('navigate')).toBeInTheDocument();
    });
  });

  describe('default case handling', () => {
    it('should default to GotM theme detail for unknown types', async () => {
      const unknownTypeThemeData = {
        ...mockThemeData,
        theme: { ...mockThemeData.theme, nomination_type: 'unknown' as any },
      };

      render(<ThemeDetail />, {
        storeOverrides: {
          dbStore: {
            getThemeDetailWithCategories: vi.fn(() => unknownTypeThemeData),
          },
        },
      });

      // Should default to GotM theme detail
      expect(await screen.findByTestId('gotm-theme-detail')).toBeInTheDocument();
    });
  });
});
