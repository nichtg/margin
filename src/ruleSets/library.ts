import type { RuleSet } from '../engine';
import { starterRuleSets } from './starters';
import { validateRuleSet, type RuleSetProblem } from './validate';

/** Thrown by `save` when a Rule Set fails validation; `problems` says what to fix. */
export class RuleSetInvalidError extends Error {
  constructor(readonly problems: RuleSetProblem[]) {
    super(problems.map((p) => p.message).join(' '));
    this.name = 'RuleSetInvalidError';
  }
}

/** The part of browser local storage the library needs. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LibraryEntry {
  id: string;
  ruleSet: RuleSet;
  /** Starters are read-only: copy one to change it. */
  readOnly: boolean;
}

/** What is kept in local storage. */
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

/**
 * The student's Rule Sets, kept in browser local storage, plus the read-only
 * starters (always listed first). Entries handed out are copies: change one,
 * then pass it to `save`.
 */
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

  /** Add a new Rule Set that starts with the "Question N" starter's rules. */
  create(name: string): LibraryEntry {
    const ruleSet = structuredClone(starterRuleSets[0]);
    ruleSet.name = this.uniqueName(name.trim() || 'New Rule Set');
    delete ruleSet.description;
    return this.add(ruleSet);
  }

  /** Replace one of the student's Rule Sets (all of it, name included). */
  save(id: string, ruleSet: RuleSet): LibraryEntry {
    const index = this.ownIndex(id);
    const problems = this.validate(id, ruleSet);
    if (problems.length) throw new RuleSetInvalidError(problems);
    this.own[index] = { id, ruleSet: structuredClone(ruleSet) };
    this.persist();
    return ownEntry(id, ruleSet);
  }

  /** What would stop `save(id, ruleSet)`; empty when it would succeed. */
  validate(id: string, ruleSet: RuleSet): RuleSetProblem[] {
    const takenNames = this.list().filter((e) => e.id !== id).map((e) => e.ruleSet.name);
    return validateRuleSet(ruleSet, { takenNames });
  }

  remove(id: string): void {
    this.own.splice(this.ownIndex(id), 1);
    this.persist();
  }

  /** Add a copy of a Rule Set (a starter or the student's own) under a new name. */
  copy(id: string): LibraryEntry {
    const source = this.require(id);
    const ruleSet = structuredClone(source.ruleSet);
    ruleSet.name = this.uniqueName(`${source.ruleSet.name} (copy)`);
    return this.add(ruleSet);
  }

  /** The Rule Set (starter or the student's own) called `name`, if any. */
  findByName(name: string): LibraryEntry | undefined {
    return this.list().find((e) => e.ruleSet.name.trim() === name.trim());
  }

  /**
   * Add a Rule Set from a Share Link or Rule Set File. When its name is taken,
   * "keep-both" adds it as `name (2)`; "replace" overwrites the student's own
   * Rule Set of that name (a starter is never replaced, so both are kept).
   */
  import(ruleSet: RuleSet, onNameTaken: 'keep-both' | 'replace' = 'keep-both'): LibraryEntry {
    const taken = this.findByName(ruleSet.name);
    if (taken && onNameTaken === 'replace' && !taken.readOnly) {
      return this.save(taken.id, { ...ruleSet, name: taken.ruleSet.name });
    }
    const named = { ...structuredClone(ruleSet), name: this.uniqueName(ruleSet.name.trim()) };
    const problems = this.validate('', named);
    if (problems.length) throw new RuleSetInvalidError(problems);
    return this.add(named);
  }

  /** `name`, or `name (2)`, `name (3)`, … whichever no Rule Set in the library uses yet. */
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
    if (!entry) throw new Error('That Rule Set no longer exists.');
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
