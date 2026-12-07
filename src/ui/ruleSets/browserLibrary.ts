import { RuleSetLibrary, type KeyValueStore } from '../../ruleSets/library';

// Local storage, or (when the browser blocks it) a store that lasts only this visit.
function openStore(): KeyValueStore {
  try {
    return localStorage;
  } catch {
    const data = new Map<string, string>();
    return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
  }
}

// This browser's store for rule sets and the last-used rule set.
export const browserStore = openStore();

// The one Rule Set library for this browser.
export const browserLibrary = new RuleSetLibrary(browserStore);
