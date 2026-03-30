import { DEFAULT_STATE } from './constants.js';

class Storage {
  constructor() {
    this.storage = chrome.storage.local;
  }

  async get(keys) {
    return new Promise((resolve) => {
      this.storage.get(keys, resolve);
    });
  }

  async set(items) {
    return new Promise((resolve) => {
      this.storage.set(items, resolve);
    });
  }

  async getState() {
    const data = await this.get(null);
    if (Object.keys(data).length === 0) {
      await this.set(DEFAULT_STATE);
      return DEFAULT_STATE;
    }

    // Deep merge defaults with stored data to ensure missing properties are filled
    return {
      game: { ...DEFAULT_STATE.game, ...data.game },
      settings: { ...DEFAULT_STATE.settings, ...data.settings },
      live: { ...DEFAULT_STATE.live, ...data.live },
      stats: { ...DEFAULT_STATE.stats, ...data.stats }
    };
  }

  async saveState(state) {
    await this.set(state);
  }

  onChange(callback) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local') {
        const stateChanges = {};
        for (let [key, { newValue }] of Object.entries(changes)) {
          stateChanges[key] = newValue;
        }
        callback(stateChanges);
      }
    });
  }
}

export const storage = new Storage();
