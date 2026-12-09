import { useEffect, useMemo } from 'react';

import { Feature } from '../stores/ApiStore';

// Each mounted consumer owns its cancellation. A new key cannot render old data,
// even during the render before its effect starts the next request.
export function useFeature<K, T>(fetchData: (key: K, signal: AbortSignal) => Promise<T>, key: K) {
  const feature = useMemo(() => new Feature((_key: K, signal: AbortSignal) => fetchData(key, signal)), [fetchData, key]);
  useEffect(() => {
    void feature.load(key);
    return () => feature.cancel();
  }, [feature, key]);
  return feature;
}
