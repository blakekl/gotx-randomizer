import { createContext } from 'react';
import SettingsStore from './SettingsStore';
import ApiStore from './ApiStore';

export class RootStore {
  settingsStore = new SettingsStore(this);
  apiStore = new ApiStore();
}

const rootStore = new RootStore();
export default createContext(rootStore);
