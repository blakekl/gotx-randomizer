import { describe, it, expect, vi } from 'vitest';
import { loadCurrentWinners } from '../../../api/operations';
import { screen } from '@testing-library/react';
import { render } from '../../../test-utils/test-utils';
import CurrentThemes from '../../../pages/Themes/CurrentThemes';
import { NominationType } from '../../../models/game';

vi.mock('../../../api/operations', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../../api/operations')>(), loadCurrentWinners: vi.fn(),
}));

describe('CurrentThemes Component Integration', () => {
  describe('basic rendering', () => {
    it('should render empty state when no current themes', async () => {
      vi.mocked(loadCurrentWinners).mockResolvedValue([]);
      render(<CurrentThemes />, {
        storeOverrides: {
          dbStore: {
            getCurrentWinners: () => [],
          },
        },
      });

      expect(
        await screen.findByText(
          'No active themes at the moment. Check back soon for new themes!',
        ),
      ).toBeInTheDocument();
    });
  });

  describe('with current themes', () => {
    const mockCurrentThemes = [
      {
        nominationType: NominationType.GOTM,
        theme: {
          id: 1,
          title: 'Test Theme',
          nomination_type: NominationType.GOTM,
          creation_date: '2025-01-01',
          description: 'Test theme description',
          created_at: '2025-01-01T00:00:00Z',
          updated_at: '2025-01-01T00:00:00Z',
          status: 'current' as const,
          displayTitle: 'Test Theme',
          nominationCount: 5,
          winners: [],
          categoryBreakdown: { 'pre 96': 0 },
        },
        winners: [
          {
            id: 1,
            title_world: 'Test Game',
            title_usa: 'Test Game',
            title_eu: 'Test Game',
            title_jap: 'Test Game',
            title_other: 'Test Game',
            year: 2020,
            system: 'NES',
            developer: 'Test Dev',
            genre: 'Action',
            img_url: '',
            time_to_beat: 10,
            screenscraper_id: 1,
            created_at: '2025-01-01',
            updated_at: '2025-01-01',
          },
        ],
        isMultiWinner: false,
      },
    ];

    it('should render current themes when available', async () => {
      const current = mockCurrentThemes[0];
      vi.mocked(loadCurrentWinners).mockResolvedValue([{
        themeId: current.theme.id, themeTitle: current.theme.title, creationDate: current.theme.creation_date,
        nominationType: current.nominationType, nominationCount: current.theme.nominationCount,
        gameId: 1, title: 'Test Game', developer: 'Test Dev', genres: ['Action'], systems: ['NES'],
        year: '2020', imgUrl: '', screenscraperId: '1', timeToBeat: 10, yearCategory: 'post 95', themeDescription: 'Test theme description',
      }]);
      render(<CurrentThemes />, {
        storeOverrides: {
          dbStore: {
            getCurrentWinners: () => mockCurrentThemes,
          },
        },
      });

      expect(await screen.findByText('Test Theme')).toBeInTheDocument();
      expect(screen.getByText('Game of the Month')).toBeInTheDocument();
      expect(screen.getByText('Test Game')).toBeInTheDocument();
    });
  });
});
