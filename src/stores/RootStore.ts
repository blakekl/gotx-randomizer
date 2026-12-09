import { createContext } from 'react';
import type DbStore from './DbStore';
import SettingsStore from './SettingsStore';
import ApiStore from './ApiStore';

export class RootStore {
  // Only legacy-route boundaries may mount consumers of this synchronous store.
  dbStore!: DbStore;
  private legacyPending: Promise<void> | undefined;
  settingsStore = new SettingsStore(this);
  apiStore = new ApiStore();
  loadLegacy(): Promise<void> {
    if (this.dbStore) return Promise.resolve();
    if (!this.legacyPending) {
      this.legacyPending = (async () => {
        const { initializeDb } = await import('../data');
        await initializeDb();
        const { default: LegacyStore } = await import('./DbStore');
        this.dbStore = new LegacyStore(this);
      })().finally(() => { this.legacyPending = undefined; });
    }
    return this.legacyPending;
  }
}

const rootStore = new RootStore();
export default createContext(rootStore);
