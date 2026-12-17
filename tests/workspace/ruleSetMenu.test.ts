import { describe, expect, it } from 'vitest';
import type { Plan, RuleSet } from '../../src/engine';
import { encodeShareLink, fromFile, toFile } from '../../src/ruleSets/codec';
import { RuleSetLibrary, type KeyValueStore } from '../../src/ruleSets/library';
import { starterRuleSets } from '../../src/ruleSets/starters';
import { applyNearMissFix } from '../../src/ui/ruleSets/preview';
import { RuleSetMenu, Workspace, type ImportDialog, type RuleSetMenuState, type SavedFile, type WorkspaceState } from '../../src/workspace';

function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

const paper = (name: string) => ({ name, size: 10, arrayBuffer: async () => new TextEncoder().encode(name).buffer as ArrayBuffer });

const emptyPlan: Plan = {
  status: 'ok',
  pageCount: 1,
  ignoreZones: { mode: 'auto', zones: [] },
  frontMatter: null,
  endMarker: null,
  questions: [],
  detected: [],
  rejectedCandidates: [],
  nearMisses: [],
  warnings: [],
};

const settle = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

function menuWith(store = memoryStore(), options: { clipboardFails?: boolean } = {}) {
  const library = new RuleSetLibrary(store);
  const copied: string[] = [];
  const saved: SavedFile[] = [];
  const built: string[] = [];
  const menu = new RuleSetMenu({
    library,
    store,
    copyText: async (text) => {
      if (options.clipboardFails) throw new Error('denied');
      copied.push(text);
    },
    save: (file) => saved.push(file),
    shareBase: 'https://margin.example/app',
  });
  const workspace = new Workspace({
    build: async (bytes, request) => {
      built.push(`${new TextDecoder().decode(bytes)} with ${request.ruleSet.name}`);
      return { plan: emptyPlan, worksheetPdf: new Uint8Array([1]) };
    },
    save: () => {},
    ruleSet: menu.state.current!.ruleSet,
    options: { workingSpace: 'half', workingSpaceStyle: 'blank', keepFrontMatter: true },
  });
  menu.connect(workspace);
  let state!: RuleSetMenuState;
  menu.subscribe((s) => (state = s));
  let ws!: WorkspaceState;
  workspace.subscribe((s) => (ws = s));
  const importing = () => {
    expect(state.dialog?.kind).toBe('import');
    return state.dialog as ImportDialog;
  };
  return { menu, workspace, library, store, copied, saved, built, importing, current: () => state, ws: () => ws };
}

const named = (name: string): RuleSet => ({ ...structuredClone(starterRuleSets[0]), name, description: undefined });

describe('Rule set menu: choosing', () => {
  it('lists the student’s rule sets and the starters, starting on the first starter', () => {
    const store = memoryStore();
    new RuleSetLibrary(store).import(named('CS2040 Tutorials'));
    const { current } = menuWith(store);

    expect(current().own.map((e) => e.ruleSet.name)).toEqual(['CS2040 Tutorials']);
    expect(current().starters.map((e) => e.ruleSet.name)).toEqual(['Question N', 'QN', 'N.']);
    expect(current().current?.ruleSet.name).toBe('Question N');
  });

  it('chooses a rule set for the workspace and remembers it for the next visit', () => {
    const store = memoryStore();
    const first = menuWith(store);
    const qn = first.current().starters[1];

    first.menu.choose(qn.id);

    expect(first.ws().ruleSet.name).toBe('QN');
    expect(first.current().current?.id).toBe(qn.id);
    expect(menuWith(store).current().current?.ruleSet.name).toBe('QN');
  });

  it('falls back to the first starter when the remembered rule set is gone', () => {
    const store = memoryStore();
    store.setItem('margin.lastRuleSet', 'deleted-id');

    expect(menuWith(store).current().current?.ruleSet.name).toBe('Question N');
  });

  it('re-runs the batch when another rule set is chosen', async () => {
    const { menu, workspace, current, built } = menuWith();
    await workspace.add([paper('a.pdf')]);

    menu.choose(current().starters[1].id);
    await settle();

    expect(built).toEqual(['a.pdf with Question N', 'a.pdf with QN']);
  });

  it('keeps the old choice until a re-run that discards edits is confirmed', async () => {
    const { menu, workspace, current, ws } = menuWith();
    await workspace.add([paper('a.pdf')]);
    workspace.open(0);
    await workspace.applyEdits(0, { questions: { d1: { discarded: true } } });
    const qn = current().starters[1];

    menu.choose(qn.id);
    expect(ws().rerun?.ruleSet.name).toBe('QN');
    expect(current().current?.ruleSet.name).toBe('Question N');

    void workspace.confirmRerun();
    expect(current().current?.id).toBe(qn.id);
  });
});

describe('Rule set menu: the import dialog', () => {
  it('opens a Share Link’s rule set in the import dialog, and Save my copy saves and chooses it', async () => {
    const { menu, current, ws, library, importing } = menuWith();

    menu.receive({ status: 'shared', ruleSet: named('CS2040 Tutorials') });
    expect(current().dialog).toMatchObject({ kind: 'import', shared: true, clash: null });
    expect(importing().incoming?.name).toBe('CS2040 Tutorials');

    menu.saveImport();

    expect(current().dialog).toBeNull();
    expect(library.findByName('CS2040 Tutorials')?.readOnly).toBe(false);
    expect(ws().ruleSet.name).toBe('CS2040 Tutorials');
    expect(current().current?.ruleSet.name).toBe('CS2040 Tutorials');
  });

  it('Cancel saves nothing', () => {
    const { menu, current } = menuWith();
    menu.receive({ status: 'shared', ruleSet: named('CS2040 Tutorials') });

    menu.closeDialog();

    expect(current().dialog).toBeNull();
    expect(current().own).toEqual([]);
  });

  it('on a name clash offers Keep both, which saves it under a new name', () => {
    const store = memoryStore();
    new RuleSetLibrary(store).import(named('CS2040 Tutorials'));
    const { menu, current } = menuWith(store);
    menu.receive({ status: 'shared', ruleSet: named('CS2040 Tutorials') });

    expect(current().dialog).toMatchObject({ clash: { name: 'CS2040 Tutorials', keepBothName: 'CS2040 Tutorials (2)', canReplace: true } });
    menu.saveImport('keep-both');

    expect(current().own.map((e) => e.ruleSet.name)).toEqual(['CS2040 Tutorials', 'CS2040 Tutorials (2)']);
    expect(current().current?.ruleSet.name).toBe('CS2040 Tutorials (2)');
  });

  it('on a name clash offers Replace mine, which overwrites the student’s rule set', () => {
    const store = memoryStore();
    new RuleSetLibrary(store).import(named('CS2040 Tutorials'));
    const { menu, current } = menuWith(store);
    const shared = { ...named('CS2040 Tutorials'), subPartStyles: ['(i)' as const] };
    menu.receive({ status: 'shared', ruleSet: shared });

    menu.saveImport('replace');

    expect(current().own).toHaveLength(1);
    expect(current().own[0].ruleSet.subPartStyles).toEqual(['(i)']);
    expect(current().current?.id).toBe(current().own[0].id);
  });

  it('cannot replace a starter, only keep both', () => {
    const { menu, current } = menuWith();
    menu.receive({ status: 'shared', ruleSet: named('QN') });

    expect(current().dialog).toMatchObject({ clash: { name: 'QN', keepBothName: 'QN (2)', canReplace: false } });
  });

  it('explains a broken Share Link without opening the dialog', () => {
    const { menu, current } = menuWith();

    menu.receive({ status: 'broken', message: 'This Share Link is broken or incomplete.' });

    expect(current().dialog).toBeNull();
    expect(current().message).toEqual({ tone: 'error', text: 'This Share Link is broken or incomplete.' });
  });

  it('Import from the menu reads a pasted Share Link or rule set file', async () => {
    const { menu, current, importing } = menuWith();
    menu.openImport();
    expect(current().dialog).toEqual({ kind: 'import', incoming: null, shared: false, clash: null, error: null });

    await menu.readImport('not a rule set');
    expect(importing().error).toBeTruthy();

    await menu.readImport(await encodeShareLink(named('From a link'), 'https://margin.example/app'));
    expect(current().dialog).toMatchObject({ kind: 'import', shared: false, error: null });
    expect(importing().incoming?.name).toBe('From a link');

    await menu.readImport(toFile(named('From a file')));
    expect(importing().incoming?.name).toBe('From a file');
  });

  it('keeps the dialog open with the reason when the rule set can’t be saved', () => {
    const { menu, current, importing } = menuWith();
    menu.receive({ status: 'shared', ruleSet: { ...named('Broken'), subPartStyles: [] as never, questionLabel: { ...named('x').questionLabel, words: [''] } } });

    menu.saveImport();

    expect(importing().error).toBeTruthy();
    expect(current().own).toEqual([]);
  });
});

describe('Rule set menu: editing safely', () => {
  function editingMine() {
    const store = memoryStore();
    const mine = new RuleSetLibrary(store).import(named('Mine'));
    const setup = menuWith(store);
    setup.menu.choose(mine.id);
    setup.menu.edit();
    return { ...setup, mine };
  }

  it('reports no changes when the editor opens, changes once the draft differs, and none once it matches again', () => {
    const { menu, current } = editingMine();
    expect(current().editing?.dirty).toBe(false);

    menu.updateDraft(named('Mine, edited'));
    expect(current().editing?.dirty).toBe(true);

    menu.updateDraft(named('Mine'));
    expect(current().editing?.dirty).toBe(false);
  });

  it('counts a removed empty field or reordered keys as no change', () => {
    const { menu, current } = editingMine();
    const { description: _, questionLabel, ...rest } = named('Mine');

    menu.updateDraft({ questionLabel: { ...questionLabel }, ...rest });

    expect(current().editing?.dirty).toBe(false);
  });

  it('Cancel with no changes closes at once without asking', () => {
    const { menu, current } = editingMine();

    menu.cancelEditing();

    expect(current().editing).toBeNull();
  });

  it('Cancel with changes asks before discarding them', () => {
    const { menu, current } = editingMine();
    menu.updateDraft(named('Mine, edited'));

    menu.cancelEditing();

    expect(current().editing?.discarding).toBe(true);
  });

  it('Keep editing goes back to the editor with the draft intact', () => {
    const { menu, current } = editingMine();
    menu.updateDraft(named('Mine, edited'));
    menu.cancelEditing();

    menu.keepEditing();

    expect(current().editing?.discarding).toBe(false);
    expect(current().editing?.draft.name).toBe('Mine, edited');
    expect(current().editing?.dirty).toBe(true);
  });

  it('Discard changes closes without saving', () => {
    const { menu, current, mine } = editingMine();
    menu.updateDraft(named('Mine, edited'));
    menu.cancelEditing();

    menu.discardChanges();

    expect(current().editing).toBeNull();
    expect(current().own.find((e) => e.id === mine.id)?.ruleSet.name).toBe('Mine');
    expect(current().current?.ruleSet.name).toBe('Mine');
  });
});

describe('Rule set menu: starter copies and new rule sets', () => {
  it('Edit on a starter opens a draft named “<name> (copy)” and adds nothing to the library', async () => {
    const { menu, workspace, current, ws, built } = menuWith();
    await workspace.add([paper('a.pdf')]);

    menu.edit();
    await settle();

    expect(current().editing?.kind).toBe('copy');
    expect(current().editing?.draft).toEqual({ ...starterRuleSets[0], name: 'Question N (copy)' });
    expect(current().editing?.dirty).toBe(false);
    expect(current().own).toEqual([]);
    expect(current().current?.ruleSet.name).toBe('Question N');
    expect(ws().ruleSet.name).toBe('Question N');
    expect(built).toEqual(['a.pdf with Question N']);
  });

  it('names the starter copy past the names already taken', () => {
    const store = memoryStore();
    new RuleSetLibrary(store).import(named('Question N (copy)'));
    const { menu, current } = menuWith(store);

    menu.edit();

    expect(current().editing?.draft.name).toBe('Question N (copy) (2)');
  });

  it('Cancel on an untouched starter copy closes without asking and leaves no copy', () => {
    const { menu, current } = menuWith();

    menu.edit();
    menu.cancelEditing();

    expect(current().editing).toBeNull();
    expect(current().own).toEqual([]);
    expect(current().current?.ruleSet.name).toBe('Question N');
  });

  it('Done on a starter copy saves it and switches the batch to it', async () => {
    const { menu, workspace, current, ws } = menuWith();
    await workspace.add([paper('a.pdf')]);

    menu.edit();
    menu.done();
    await settle();

    expect(current().editing).toBeNull();
    const [copy] = current().own;
    expect(copy.ruleSet.name).toBe('Question N (copy)');
    expect(current().current?.id).toBe(copy.id);
    expect(ws().ruleSet.name).toBe('Question N (copy)');
  });

  it('Edit on the student’s own rule set edits it in place', () => {
    const store = memoryStore();
    const mine = new RuleSetLibrary(store).import(named('Mine'));
    const { menu, current } = menuWith(store);
    menu.choose(mine.id);

    menu.edit();

    expect(current().editing?.kind).toBe('own');
    expect(current().editing?.draft).toEqual(mine.ruleSet);
  });

  it('New opens a blank draft with automatic settings, whatever rule set is chosen, and adds nothing', () => {
    const store = memoryStore();
    const mine = new RuleSetLibrary(store).import({ ...named('Mine'), questionLabel: { ...named('Mine').questionLabel, words: ['Problem'] } });
    const { menu, current } = menuWith(store);
    menu.choose(mine.id);

    menu.create();

    expect(current().editing?.kind).toBe('new');
    expect(current().editing?.draft).toEqual({
      formatVersion: 1,
      name: '',
      questionLabel: { words: [], numberStyle: '1', trailingPunctuation: ['', '.', ':'], allowLetterSuffix: true, startOfLineOnly: true },
      subPartStyles: ['(a)', 'a.'],
      ignoreZones: { mode: 'auto' },
      endMarker: { mode: 'auto' },
      splitPolicy: { structured: true, mcq: false },
      defaults: { workingSpace: 'quarter', keepFrontMatter: true },
    });
    expect(current().editing?.dirty).toBe(false);
    expect(current().own.map((e) => e.ruleSet.name)).toEqual(['Mine']);
  });

  it('cancelling an untouched new rule set leaves nothing behind', () => {
    const { menu, current } = menuWith();

    menu.create();
    menu.cancelEditing();

    expect(current().editing).toBeNull();
    expect(current().own).toEqual([]);
    expect(current().current?.ruleSet.name).toBe('Question N');
  });

  it('Done on a new rule set saves it and switches the batch to it', async () => {
    const { menu, current, ws } = menuWith();
    menu.create();

    menu.updateDraft({ ...current().editing!.draft, name: 'CS2040 Tutorials', questionLabel: { ...current().editing!.draft.questionLabel, words: ['Tutorial'] } });
    menu.done();
    await settle();

    expect(current().editing).toBeNull();
    expect(current().own.map((e) => e.ruleSet.name)).toEqual(['CS2040 Tutorials']);
    expect(current().current?.ruleSet.name).toBe('CS2040 Tutorials');
    expect(ws().ruleSet.name).toBe('CS2040 Tutorials');
  });

  it('Done on a new rule set with a taken name keeps the editor open with the reason and saves nothing', () => {
    const { menu, current } = menuWith();
    menu.create();

    menu.updateDraft({ ...current().editing!.draft, name: 'QN' });
    menu.done();

    expect(current().editing?.saveError).toMatch(/QN/);
    expect(current().own).toEqual([]);
  });
});

describe('Rule set menu: acting on the current rule set', () => {
  it('Delete asks in a dialog first, and Cancel keeps the rule set', () => {
    const store = memoryStore();
    const mine = new RuleSetLibrary(store).import(named('Mine'));
    const { menu, current } = menuWith(store);
    menu.choose(mine.id);

    menu.askDelete();
    expect(current().dialog).toEqual({ kind: 'delete', name: 'Mine' });
    menu.closeDialog();

    expect(current().own.map((e) => e.ruleSet.name)).toEqual(['Mine']);
  });

  it('confirming Delete removes the rule set and goes back to the first starter', () => {
    const store = memoryStore();
    const mine = new RuleSetLibrary(store).import(named('Mine'));
    const { menu, current, ws } = menuWith(store);
    menu.choose(mine.id);

    menu.askDelete();
    menu.confirmDelete();

    expect(current().dialog).toBeNull();
    expect(current().own).toEqual([]);
    expect(ws().ruleSet.name).toBe('Question N');
    expect(current().current?.ruleSet.name).toBe('Question N');
  });

  it('cannot delete a starter', () => {
    const { menu, current } = menuWith();

    menu.askDelete();

    expect(current().dialog).toBeNull();
    expect(current().starters).toHaveLength(3);
  });

  it('Duplicate on a starter makes “<name> (copy)” and chooses it without re-running the batch or saying so', async () => {
    const { menu, workspace, current, ws, built } = menuWith();
    await workspace.add([paper('a.pdf')]);

    menu.duplicate();
    await settle();

    const [copy] = current().own;
    expect(copy.ruleSet.name).toBe('Question N (copy)');
    expect(current().current?.id).toBe(copy.id);
    expect(ws().ruleSet.name).toBe('Question N (copy)');
    expect(current().editing).toBeNull();
    expect(built).toEqual(['a.pdf with Question N']);
    expect(ws().rerun).toBeNull();
    expect(current().message?.text).not.toMatch(/run/i);
  });

  it('saving an edit to the current rule set re-runs the batch with it', async () => {
    const store = memoryStore();
    const mine = new RuleSetLibrary(store).import(named('Mine'));
    const { menu, workspace, current, built } = menuWith(store);
    menu.choose(mine.id);
    await workspace.add([paper('a.pdf')]);

    menu.edit();
    expect(current().editing?.draft.name).toBe('Mine');
    menu.updateDraft(named('Mine, edited'));
    menu.done();
    await settle();

    expect(current().editing).toBeNull();
    expect(current().current?.ruleSet.name).toBe('Mine, edited');
    expect(built).toEqual(['a.pdf with Mine', 'a.pdf with Mine, edited']);
  });

  it('Done after a one-tap near-miss fix saves the fix with the rest of the draft', async () => {
    const store = memoryStore();
    const mine = new RuleSetLibrary(store).import(named('Mine'));
    const { menu, library, current } = menuWith(store);
    menu.choose(mine.id);

    menu.edit();
    const draft = current().editing!.draft;
    menu.updateDraft(applyNearMissFix({ ...draft, name: 'Mine, fixed' }, { fix: { word: 'Qn', symbol: '*' } }));
    await menu.done();

    expect(current().editing).toBeNull();
    expect(library.get(mine.id)?.ruleSet.questionLabel).toMatchObject({
      words: [...draft.questionLabel.words, 'Qn'],
      trailingPunctuation: [...draft.questionLabel.trailingPunctuation, '*'],
    });
  });

  it('Done keeps the editor open with the reason when the draft can’t be saved', () => {
    const store = memoryStore();
    const mine = new RuleSetLibrary(store).import(named('Mine'));
    const { menu, current } = menuWith(store);
    menu.choose(mine.id);

    menu.edit();
    menu.updateDraft(named('QN'));
    menu.done();

    expect(current().editing?.saveError).toMatch(/QN/);
    expect(current().current?.ruleSet.name).toBe('Mine');
  });

  it('copies a Share Link to the clipboard and says so', async () => {
    const { menu, current, copied } = menuWith();

    await menu.copyShareLink();

    expect(copied).toHaveLength(1);
    expect(copied[0]).toMatch(/^https:\/\/margin\.example\/app#rule-set=1/);
    expect(current().message).toEqual({ tone: 'ok', text: 'Share link copied. Anyone who opens it gets their own copy of this rule set.' });
  });

  it('says plainly when the clipboard refuses the Share Link', async () => {
    const { menu, current } = menuWith(memoryStore(), { clipboardFails: true });

    await menu.copyShareLink();

    expect(current().message?.tone).toBe('error');
    expect(current().message?.text).toMatch(/Couldn’t copy the share link/);
  });

  it('saves the current rule set as a rule set file', () => {
    const { menu, saved } = menuWith();

    menu.saveToFile();

    expect(saved).toHaveLength(1);
    expect(saved[0].type).toBe('application/json');
    expect(saved[0].name).toMatch(/\.margin\.json$/);
    expect(fromFile(new TextDecoder().decode(saved[0].bytes)).name).toBe('Question N');
  });
});
