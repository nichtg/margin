import type { RuleSet } from '../engine';
import { starterRuleSets } from './starters';
import { validateRuleSet, type RuleSetError } from './validate';

export class RuleSetInvalidError extends Error {
  constructor(readonly errors: RuleSetError[]) {
    super(errors.map((p) => p.message).join(' '));
    this.name = 'RuleSetInvalidError';
  }
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LibraryEntry {
  id: string;
  ruleSet: RuleSet;
  readOnly: boolean;
}

interface Stored {
  version: 1;
  ruleSets: { id: string; ruleSet: RuleSet }[];
}

export const STORAGE_KEY = 'margin.ruleSets';

const starterEntries: readonly LibraryEntry[] = starterRuleSets.map((ruleSet, i) => ({
  id: `starter:${i}`,
  ruleSet,
  readOnly: true,
}));

export class RuleSetLibrary {
  private own: { id: string; ruleSet: RuleSet }[];

  constructor(
    private readonly store: KeyValueStore,
    private readonly newId: () => string = () => crypto.randomUUID(),
  ) {
    this.own = load(store);
  }

  list(): LibraryEntry[] {
    return [...starterEntries, ...this.own.map((e) => ownEntry(e.id, e.ruleSet))];
  }

  get(id: string): LibraryEntry | undefined {
    return this.list().find((e) => e.id === id);
  }

  create(name: string): LibraryEntry {
    const ruleSet = structuredClone(starterRuleSets[0]);
    ruleSet.name = this.uniqueName(name.trim() || 'New rule set');
    delete ruleSet.description;
    return this.add(ruleSet);
  }

  save(id: string, ruleSet: RuleSet): LibraryEntry {
    const index = this.ownIndex(id);
    const errors = this.validate(id, ruleSet);
    if (errors.length) throw new RuleSetInvalidError(errors);
    this.own[index] = { id, ruleSet: structuredClone(ruleSet) };
    this.persist();
    return ownEntry(id, ruleSet);
  }

  validate(id: string, ruleSet: RuleSet): RuleSetError[] {
    const takenNames = this.list().filter((e) => e.id !== id).map((e) => e.ruleSet.name);
    return validateRuleSet(ruleSet, { takenNames });
  }

  remove(id: string): void {
    this.own.splice(this.ownIndex(id), 1);
    this.persist();
  }

  copy(id: string): LibraryEntry {
    const source = this.require(id);
    const ruleSet = structuredClone(source.ruleSet);
    ruleSet.name = this.uniqueName(`${source.ruleSet.name} (copy)`);
    return this.add(ruleSet);
  }

  findByName(name: string): LibraryEntry | undefined {
    return this.list().find((e) => e.ruleSet.name.trim() === name.trim());
  }

  import(ruleSet: RuleSet, onNameTaken: 'keep-both' | 'replace' = 'keep-both'): LibraryEntry {
    const taken = this.findByName(ruleSet.name);
    if (taken && onNameTaken === 'replace' && !taken.readOnly) {
      return this.save(taken.id, { ...ruleSet, name: taken.ruleSet.name });
    }
    const named = { ...structuredClone(ruleSet), name: this.uniqueName(ruleSet.name.trim()) };
    const errors = this.validate('', named);
    if (errors.length) throw new RuleSetInvalidError(errors);
    return this.add(named);
  }

  uniqueName(name: string): string {
    const taken = new Set(this.list().map((e) => e.ruleSet.name));
    let candidate = name;
    for (let n = 2; taken.has(candidate); n++) candidate = `${name} (${n})`;
    return candidate;
  }

  private add(ruleSet: RuleSet): LibraryEntry {
    const id = this.newId();
    this.own.push({ id, ruleSet: structuredClone(ruleSet) });
    this.persist();
    return ownEntry(id, ruleSet);
  }

  private ownIndex(id: string): number {
    const entry = this.require(id);
    if (entry.readOnly) throw new Error(`"${entry.ruleSet.name}" is a starter and is read-only. Copy it to make changes.`);
    return this.own.findIndex((e) => e.id === id);
  }

  private require(id: string): LibraryEntry {
    const entry = this.get(id);
    if (!entry) throw new Error('That rule set no longer exists.');
    return entry;
  }

  private persist() {
    const stored: Stored = { version: 1, ruleSets: this.own };
    this.store.setItem(STORAGE_KEY, JSON.stringify(stored));
  }
}

const ownEntry = (id: string, ruleSet: RuleSet): LibraryEntry => ({
  id,
  ruleSet: structuredClone(ruleSet),
  readOnly: false,
});

function load(store: KeyValueStore): Stored['ruleSets'] {
  try {
    const stored = JSON.parse(store.getItem(STORAGE_KEY) ?? 'null') as Stored | null;
    return stored?.version === 1 && Array.isArray(stored.ruleSets) ? stored.ruleSets : [];
  } catch {
    return [];
  }
}
