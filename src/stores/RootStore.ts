import { createContext } from 'react';
import DbStore from './DbStore';
import SettingsStore from './SettingsStore';
import ApiStore from './ApiStore';

export class RootStore {
  dbStore: DbStore = new DbStore(this);
  settingsStore = new SettingsStore(this);
  apiStore = new ApiStore();
}

const rootStore = new RootStore();
export default createContext(rootStore);
