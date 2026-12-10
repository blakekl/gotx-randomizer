import { observer } from 'mobx-react-lite';
import { Feature } from '../stores/ApiStore';

export const LoadFeedback = observer(({ feature, label }: { feature: Pick<Feature<unknown, unknown>, 'status' | 'error' | 'retry'>; label: string }) => {
  if (feature.status === 'error') return <div role="alert" className="notification is-danger">{feature.error?.message}<button className="button ml-3" onClick={() => void feature.retry()}>Retry</button></div>;
  if (feature.status === 'idle' || feature.status === 'loading') return <div role="status" className="notification">Loading {label}…</div>;
  return null;
});
