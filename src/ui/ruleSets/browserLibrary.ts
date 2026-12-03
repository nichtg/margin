import { RuleSetLibrary, type KeyValueStore } from '../../ruleSets/library';

/** Local storage, or (when the browser blocks it) a store that lasts only this visit. */
function browserStore(): KeyValueStore {
  try {
    return localStorage;
  } catch {
    const data = new Map<string, string>();
    return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
  }
}

/** The one Rule Set library for this browser. */
export const browserLibrary = new RuleSetLibrary(browserStore());
