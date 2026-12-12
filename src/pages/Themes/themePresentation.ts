import { ApiThemeNomination } from '../../api/operations';
import { Game, NominationWithGame, getBestGameTitle } from '../../models/game';

export type ThemeGame = Game | ApiThemeNomination['game'];
export type ThemeNomination = NominationWithGame | ApiThemeNomination;
export const themeGameTitle = (game: ThemeGame) => 'title' in game ? game.title : getBestGameTitle(game);
