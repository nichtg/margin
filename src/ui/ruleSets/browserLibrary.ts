import { RuleSetLibrary, type KeyValueStore } from '../../ruleSets/library';

function openStore(): KeyValueStore {
  try {
    return localStorage;
  } catch {
    const data = new Map<string, string>();
    return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
  }
}

export const browserStore = openStore();

export const browserLibrary = new RuleSetLibrary(browserStore);
