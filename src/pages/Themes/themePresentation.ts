import { ApiThemeNomination } from '../../api/operations';

export type ThemeGame = ApiThemeNomination['game'];
export type ThemeNomination = ApiThemeNomination;
export const themeGameTitle = (game: ThemeGame) => game.title;
