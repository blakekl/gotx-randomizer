import { createContext, useContext, useEffect, useState } from 'react';
import { Feature } from '../../stores/ApiStore';
import { loadStatisticsTab, StatisticsData, StatisticsTab } from '../../api/statistics';

export const StatisticsDataContext = createContext<StatisticsData | null>(null);
export function useStatisticsData() {
  const data = useContext(StatisticsDataContext);
  if (!data) throw new Error('Statistics charts require their route data owner.');
  return data;
}

// Route-local owners survive tab switches, never route unmounts. Cleanup cancels
// only unfinished work: complete results remain available without another load.
export function useStatisticsTab(tab: StatisticsTab) {
  const [owners] = useState(() => ({
    nominations: new Feature(loadStatisticsTab),
    completions: new Feature(loadStatisticsTab),
    ttb: new Feature(loadStatisticsTab),
  }));
  const feature = owners[tab];
  useEffect(() => {
    if (feature.status !== 'success') void feature.load(tab);
    return () => { if (feature.status !== 'success') feature.cancel(); };
  }, [feature, tab]);
  useEffect(() => () => {
    // cancel rather than permanently dispose: React StrictMode replays effects
    // on the same mounted owner. Losing the route drops all cache references.
    for (const owner of Object.values(owners)) owner.cancel();
  }, [owners]);
  return feature;
}
