import { describe, expect, it } from 'vitest';
import { RuleSetInvalidError, RuleSetLibrary, type KeyValueStore } from '../../src/ruleSets/library';

/** Stands in for browser local storage; shared between "visits". */
function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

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

    const created = library.create('CS2040 tutorials');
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
    const mine = library.create('Mine');

    const broken = structuredClone(mine.ruleSet);
    broken.questionLabel.advancedPattern = 'Q(\d+';
    expect(() => library.save(mine.id, broken)).toThrow(RuleSetInvalidError);
    expect(() => library.save(mine.id, { ...mine.ruleSet, name: 'QN' })).toThrow(/already called "QN"/);

    expect(new RuleSetLibrary(store).get(mine.id)?.ruleSet).toEqual(mine.ruleSet);
  });

  it('still opens with the starters when stored data is damaged', () => {
    const store = memoryStore();
    store.setItem('margin.ruleSets', '{not json');

    expect(new RuleSetLibrary(store).list()).toHaveLength(3);
  });

  it('remembers Manual Ignore Zones and End Marker modes on the next visit, and refuses broken ones', () => {
    const store = memoryStore();
    const library = new RuleSetLibrary(store);
    const created = library.create('Tutorials');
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

