import { useEffect } from 'react';
import { useStores } from '../../stores/useStores';
import { GAME_POOLS, loadGamePools, type GamePool } from '../../api/operations';
import { useFeature } from '../../api/useFeature';

export function useGamePool() {
  const { settingsStore: settings } = useStores();
  const enabled: Record<GamePool, boolean> = {
    gotmRunnerUp: settings.includeGotmRunnerUp, gotmWinners: settings.includeGotmWinners,
    retrobits: settings.includeRetrobits, rpgRunnerUp: settings.includeRpgRunnerUp,
    rpgWinners: settings.includeRpgWinners,
  };
  const key = (Object.keys(GAME_POOLS) as GamePool[]).filter((name) => enabled[name]).join(',');
  const feature = useFeature(loadGamePools, key);
  const data = feature.data;
  useEffect(() => {
    if (!data?.length) return;
    const times = data.map((game) => Math.max(0, game.timeToBeat ?? 0));
    const max = Math.max(...times) || Number.MAX_SAFE_INTEGER;
    const min = Math.min(...times);
    if (max !== min) {
      settings.setHltbMax(max);
      settings.setHltbMin(min);
    }
  }, [data, settings]);
  const games = (data ?? []).filter((game) =>
    (settings.includeHiddenGames || !settings.hiddenGames.includes(game.id)) &&
    (game.timeToBeat ?? 0) >= settings.hltbFilter[0] &&
    (game.timeToBeat ?? 0) <= settings.hltbFilter[1]);
  return { feature, games };
}
