import type { Game, NominationListItem } from '../../models/game';

// Synthetic presentation records only. This is not a database/store contract and
// is never imported by production source. Older scenarios keep their row fixtures
// while adapters supply the API-shaped component boundary.
export interface PresentationRecords {
  allGames: Record<'gotmRunnerUp' | 'gotmWinners' | 'retrobits' | 'rpgRunnerUp' | 'rpgWinners', Game[]>;
  getGameById: (id: number) => Game | null;
  getNominationsByGame: (id: number) => NominationListItem[];
  [fixture: string]: any;
}
