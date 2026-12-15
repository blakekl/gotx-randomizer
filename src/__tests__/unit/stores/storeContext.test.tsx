import { describe, it, expect, afterEach } from 'vitest';
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import RootContext, { RootStore } from '../../../stores/RootStore';
import { useStores } from '../../../stores/useStores';

afterEach(cleanup);

describe('Store context', () => {
  it('provides the owned settings and API stores to consumers', () => {
    const root = new RootStore();
    const Consumer = () => {
      const stores = useStores();
      expect(stores).toBe(root);
      return <><span>{stores.settingsStore.hiddenGames.length} hidden</span><span>{stores.apiStore ? 'API available' : 'API missing'}</span></>;
    };
    render(<RootContext.Provider value={root}><Consumer /></RootContext.Provider>);
    expect(screen.getByText('0 hidden')).toBeInTheDocument();
    expect(screen.getByText('API available')).toBeInTheDocument();
  });

  it('allows a consumer to invoke its provided settings action', () => {
    const root = new RootStore();
    const before = root.settingsStore.includeGotmRunnerUp;
    const Consumer = () => {
      const { settingsStore } = useStores();
      return <button onClick={() => settingsStore.toggleGotmRunnerUp()}>Toggle runner up</button>;
    };
    render(<RootContext.Provider value={root}><Consumer /></RootContext.Provider>);
    fireEvent.click(screen.getByRole('button', { name: 'Toggle runner up' }));
    expect(root.settingsStore.includeGotmRunnerUp).toBe(!before);
  });

  it('keeps independently constructed roots isolated', () => {
    const first = new RootStore();
    const second = new RootStore();
    first.settingsStore.toggleGotmRunnerUp();
    expect(first.settingsStore.includeGotmRunnerUp).not.toBe(second.settingsStore.includeGotmRunnerUp);
    expect(first.apiStore).not.toBe(second.apiStore);
  });
});
