import type { ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from './stores/useStores';
import type { RootStore } from './stores/RootStore';
import { useFeature } from './api/useFeature';
import { LoadFeedback } from './api/LoadFeedback';

async function loadLegacy(root: RootStore): Promise<boolean> {
  await root.loadLegacy();
  return true;
}
export const LegacyBoundary = observer(({ children }: { children: ReactNode }) => {
  const root = useStores();
  const feature = useFeature(loadLegacy, root);
  return feature.status === 'success' ? <>{children}</> : <LoadFeedback feature={feature} label="legacy database" />;
});
