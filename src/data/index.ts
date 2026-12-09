import type initDbClient from './initDbClient';

let dbClient: Awaited<ReturnType<typeof initDbClient>>;
let pending: Promise<void> | undefined;
export function initializeDb(): Promise<void> {
  if (dbClient) return Promise.resolve();
  if (!pending) {
    pending = import('./initDbClient').then(async ({ default: initialize }) => {
      dbClient = await initialize();
    }).finally(() => { pending = undefined; });
  }
  return pending;
}
export { dbClient as default };
