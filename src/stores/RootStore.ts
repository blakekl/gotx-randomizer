import { createContext } from 'react';
import type DbStore from './DbStore';
import SettingsStore from './SettingsStore';
import ApiStore from './ApiStore';

export class RootStore {
  // Type-only compatibility for legacy component fixtures; never initialized by the app.
  dbStore!: DbStore;
  settingsStore = new SettingsStore(this);
  apiStore = new ApiStore();
}

const rootStore = new RootStore();
export default createContext(rootStore);
