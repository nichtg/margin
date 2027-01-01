import { describe, expect, it } from 'vitest';
import { RuleSetInvalidError, RuleSetLibrary, type KeyValueStore } from '../../src/ruleSets/library';
import { starterRuleSets } from '../../src/ruleSets/starters';

function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

const named = (name: string) => ({ ...structuredClone(starterRuleSets[0]), name });

describe('Rule Set library', () => {
  it('starts with the three read-only starters', () => {
    const library = new RuleSetLibrary(memoryStore());

    const entries = library.list();
    expect(entries.map((e) => e.ruleSet.name)).toEqual(['Question N', 'QN', 'N.']);
    expect(entries.every((e) => e.readOnly)).toBe(true);
  });

  it('copies a starter into an editable Rule Set that is remembered on the next visit', () => {
    const store = memoryStore();
    const library = new RuleSetLibrary(store);
    const qn = library.list()[1];

    const copy = library.copy(qn.id);

    expect(copy.readOnly).toBe(false);
    expect(copy.ruleSet.name).toBe('QN (copy)');
    expect(copy.ruleSet.questionLabel).toEqual(qn.ruleSet.questionLabel);
    copy.ruleSet.questionLabel.words.push('Problem');
    expect(qn.ruleSet.questionLabel.words).toEqual(['Q']);

    const nextVisit = new RuleSetLibrary(store);
    expect(nextVisit.list().map((e) => e.ruleSet.name)).toEqual(['Question N', 'QN', 'N.', 'QN (copy)']);
    expect(nextVisit.get(copy.id)?.readOnly).toBe(false);
  });

  it("creates, edits, renames and deletes the student's own Rule Sets", () => {
    const store = memoryStore();
    const library = new RuleSetLibrary(store);

    const created = library.create(named('CS2040 tutorials'));
    expect(created.ruleSet.name).toBe('CS2040 tutorials');
    expect(created.readOnly).toBe(false);

    const edited = structuredClone(created.ruleSet);
    edited.name = 'CS2040 tutorials, AY24/25';
    edited.description = 'Weekly sheets';
    edited.questionLabel.words = ['Discussion'];
    edited.defaults = { workingSpace: 'full', keepFrontMatter: false };
    library.save(created.id, edited);

    expect(new RuleSetLibrary(store).get(created.id)?.ruleSet).toEqual(edited);

    library.remove(created.id);
    expect(library.get(created.id)).toBeUndefined();
    expect(new RuleSetLibrary(store).list()).toHaveLength(3);
  });

  it('refuses to change or delete a starter', () => {
    const library = new RuleSetLibrary(memoryStore());
    const starter = library.list()[0];
    const changed = { ...structuredClone(starter.ruleSet), name: 'Mine' };

    expect(() => library.save(starter.id, changed)).toThrow(/starter.*read-only/i);
    expect(() => library.remove(starter.id)).toThrow(/starter.*read-only/i);
    expect(library.list()[0].ruleSet.name).toBe('Question N');
  });

  it('refuses to save an invalid Rule Set, keeping the last good version', () => {
    const store = memoryStore();
    const library = new RuleSetLibrary(store);
    const mine = library.create(named('Mine'));

    const broken = structuredClone(mine.ruleSet);
    broken.questionLabel.advancedPattern = 'Q(\d+';
    expect(() => library.save(mine.id, broken)).toThrow(RuleSetInvalidError);
    expect(() => library.save(mine.id, { ...mine.ruleSet, name: 'QN' })).toThrow(/already called "QN"/);

    expect(new RuleSetLibrary(store).get(mine.id)?.ruleSet).toEqual(mine.ruleSet);
  });

  it('refuses to create an invalid Rule Set or one with a taken name', () => {
    const store = memoryStore();
    const library = new RuleSetLibrary(store);

    expect(() => library.create(named(''))).toThrow(RuleSetInvalidError);
    expect(() => library.create(named('QN'))).toThrow(/already called "QN"/);

    expect(new RuleSetLibrary(store).list()).toHaveLength(3);
  });

  it('still opens with the starters when stored data is damaged', () => {
    const store = memoryStore();
    store.setItem('margin.ruleSets', '{not json');

    expect(new RuleSetLibrary(store).list()).toHaveLength(3);
  });

  describe('importing a shared Rule Set', () => {
    function withMine(name: string) {
      const store = memoryStore();
      const library = new RuleSetLibrary(store);
      const mine = library.create(named(name));
      return { store, library, mine };
    }
    const shared = (name: string) => ({ ...structuredClone(library0().list()[1].ruleSet), name, description: 'Shared' });
    const library0 = () => new RuleSetLibrary(memoryStore());

    it("adds a Rule Set with a new name as the student's own", () => {
      const { store, library } = withMine('Mine');

      const entry = library.import(shared('CS2040 Tutorials'));

      expect(entry.readOnly).toBe(false);
      expect(entry.ruleSet).toEqual(shared('CS2040 Tutorials'));
      expect(new RuleSetLibrary(store).get(entry.id)?.ruleSet.name).toBe('CS2040 Tutorials');
    });

    it('reports which Rule Set already has the name', () => {
      const { library, mine } = withMine('CS2040 Tutorials');

      expect(library.findByName('CS2040 Tutorials')?.id).toBe(mine.id);
      expect(library.findByName('QN')?.readOnly).toBe(true);
      expect(library.findByName('Something else')).toBeUndefined();
    });

    it('keeps both by default, renaming the import', () => {
      const { library, mine } = withMine('CS2040 Tutorials');

      const entry = library.import(shared('CS2040 Tutorials'));

      expect(entry.ruleSet.name).toBe('CS2040 Tutorials (2)');
      expect(entry.ruleSet.description).toBe('Shared');
      expect(library.get(mine.id)?.ruleSet).toEqual(mine.ruleSet);
    });

    it("replaces the student's Rule Set of the same name when asked", () => {
      const { store, library, mine } = withMine('CS2040 Tutorials');

      const entry = library.import(shared('CS2040 Tutorials'), 'replace');

      expect(entry.id).toBe(mine.id);
      expect(new RuleSetLibrary(store).get(mine.id)?.ruleSet).toEqual(shared('CS2040 Tutorials'));
      expect(library.list().filter((e) => e.ruleSet.name === 'CS2040 Tutorials')).toHaveLength(1);
    });

    it('never replaces a starter: it keeps both instead', () => {
      const { library } = withMine('Mine');

      const entry = library.import(shared('QN'), 'replace');

      expect(entry.ruleSet.name).toBe('QN (2)');
      expect(library.findByName('QN')?.readOnly).toBe(true);
    });

    it('refuses an invalid Rule Set', () => {
      const { library } = withMine('Mine');

      expect(() => library.import(shared('   '))).toThrow(RuleSetInvalidError);
    });
  });

  it('remembers Manual Ignore Zones and End Marker modes on the next visit, and refuses broken ones', () => {
    const store = memoryStore();
    const library = new RuleSetLibrary(store);
    const created = library.create(named('Tutorials'));
    const edited = structuredClone(created.ruleSet);
    edited.ignoreZones = { mode: 'manual', top: 0.08, bottom: 0.05 };
    edited.endMarker = { mode: 'manual', text: 'End of tutorial' };

    library.save(created.id, edited);

    const saved = new RuleSetLibrary(store).get(created.id)!.ruleSet;
    expect(saved.ignoreZones).toEqual({ mode: 'manual', top: 0.08, bottom: 0.05 });
    expect(saved.endMarker).toEqual({ mode: 'manual', text: 'End of tutorial' });
    expect(() => library.save(created.id, { ...edited, endMarker: { mode: 'manual', text: '' } })).toThrow(RuleSetInvalidError);
  });
});

