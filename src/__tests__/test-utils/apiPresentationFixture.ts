import { useMemo } from 'react';
import { useStores } from '../../stores/useStores';
import type { Game, NominationWithGame } from '../../models/game';
import type { PresentationRecords } from './presentationRecords';

// Legacy presentation suites use their existing synthetic records through the
// API-shaped feature seam. Network/cancellation contracts are tested separately
// with the real useFeature and fetch in ApiGames/ApiGameDetails.
export function toApiGame(game: Game) {
  return {
    id: game.id, title: game.title_world || game.title_usa || '',
    titleUsa: game.title_usa ?? null, titleWorld: game.title_world ?? null,
    titleEu: game.title_eu ?? null, titleJp: game.title_jap ?? null,
    titleOther: game.title_other ?? null, year: String(game.year ?? ''),
    developer: game.developer ?? null, systems: game.system ? [game.system] : null,
    genres: game.genre ? [game.genre] : null, imgUrl: game.img_url ?? null,
    screenscraperId: game.screenscraper_id == null ? null : String(game.screenscraper_id),
    igdbId: null, timeToBeat: game.time_to_beat ?? null,
  };
}
export function toApiThemeNomination(row: NominationWithGame) {
  return { description: row.description, winner: row.winner, yearCategory: row.yearCategory,
    user_name: row.user_name, game: toApiGame(row.game) };
}

export function usePresentationFeature(loader: { name: string }, key: string | number) {
  const { dbStore } = useStores() as unknown as { dbStore: PresentationRecords };
  const data = useMemo(() => {
    if (typeof key === 'string') {
      const pools = dbStore.allGames;
      return [...new Map(key.split(',').flatMap((name) =>
        pools[name as keyof typeof pools] ?? []).map((game) => [game.id, toApiGame(game)])).values()];
    }
    if (loader.name === 'loadGameNominations') return dbStore.getNominationsByGame(key).map((row) => ({
      gameId: row.game_id, title: row.game_title, userName: row.user_name,
      date: row.date, gameDescription: row.game_description, themeTitle: row.theme_title,
      themeDescription: row.theme_description, nominationType: row.nomination_type, winner: row.winner,
    }));
    const game = dbStore.getGameById(key);
    return game ? toApiGame(game) : null;
  }, [dbStore, key, loader.name]);
  return { data, status: data === null || (Array.isArray(data) && !data.length) ? 'empty' : 'success', error: null };
}
