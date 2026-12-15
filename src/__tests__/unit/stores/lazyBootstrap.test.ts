import { afterEach, expect, it, vi } from 'vitest';
afterEach(() => vi.unstubAllGlobals());
it('does not fetch data when the root context cold-loads', async () => {
  const http = vi.fn();
  vi.stubGlobal('fetch', http);
  const { RootStore } = await import('../../../stores/RootStore');
  const root = new RootStore();
  expect(root.apiStore).toBeDefined();
  expect(http).not.toHaveBeenCalled();
});
