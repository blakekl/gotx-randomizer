import { expect, it, vi } from 'vitest';
// Unmock the data module itself: the test must detect actual eager initialization,
// not a component store mock concealing startup work.
vi.unmock('../../../data');
vi.unmock('../../../data/index');
vi.mock('../../../data/initDbClient', () => ({ default: vi.fn(async () => ({
  getGotmRunnerup: () => [], getGotmWinners: () => [], getRetrobits: () => [],
  getRpgRunnerup: () => [], getRpgWinners: () => [],
})) }));
it('does not initialize SQLite when the root context cold-loads', async () => {
  const init = (await import('../../../data/initDbClient')).default;
  await import('../../../stores/RootStore');
  expect(init).not.toHaveBeenCalled();
});
