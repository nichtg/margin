import type { BatchSource } from '../batch';
import type { RuleSet } from '../engine';
import { optionsFrom } from '../ruleSets/starters';
import { encodeShareLink, fromAny, ruleSetFileName, toFile } from '../ruleSets/codec';
import type { KeyValueStore, LibraryEntry, RuleSetLibrary } from '../ruleSets/library';
import { paperKey, PREVIEW_ONLY, previewPapers, withPreviewOnly, type PreviewPaper } from './previewPapers';
import type { ShareLinkArrival } from './shareLinkArrival';
import type { BuildWorksheet, SavedFile, Workspace } from './workspace';

export const LAST_USED_KEY = 'margin.lastRuleSet';

export interface RuleSetMenuDeps {
  library: RuleSetLibrary;
  store: KeyValueStore;
  copyText: (text: string) => Promise<void>;
  save: (file: SavedFile) => void;
  build: BuildWorksheet;
  shareBase?: string;
}

export interface NameClash {
  name: string;
  keepBothName: string;
  canReplace: boolean;
}

export type OnNameTaken = 'keep-both' | 'replace';

export interface ImportDialog {
  kind: 'import';
  incoming: RuleSet | null;
  shared: boolean;
  clash: NameClash | null;
  error: string | null;
}

export interface DeleteDialog {
  kind: 'delete';
  name: string;
}

export type MenuDialog = ImportDialog | DeleteDialog;

export interface FieldToFix {
  field: string;
}

export interface Editing {
  id: string;
  draft: RuleSet;
  dirty: boolean;
  discarding: boolean;
  saveError: string | null;
  triedDone: boolean;
  fix: FieldToFix | null;
  checking: boolean;
  noQuestions: PreviewPaper[] | null;
  previewOnly: BatchSource | null;
  previewing: string | null;
}

interface Session extends Omit<Editing, 'dirty'> {
  fresh: boolean;
  saved: RuleSet;
}

export interface MenuMessage {
  tone: 'ok' | 'error';
  text: string;
}

export interface RuleSetMenuState {
  own: readonly LibraryEntry[];
  starters: readonly LibraryEntry[];
  current: LibraryEntry | null;
  dialog: MenuDialog | null;
  message: MenuMessage | null;
  editing: Editing | null;
}

type Listener = (state: RuleSetMenuState) => void;

export class RuleSetMenu {
  #deps: RuleSetMenuDeps;
  #listeners = new Set<Listener>();
  #currentId: string;
  #libraryIdOf = new WeakMap<RuleSet, string>();
  #workspace: Workspace | null = null;
  #dialog: MenuDialog | null = null;
  #message: MenuMessage | null = null;
  #editing: Session | null = null;
  #state: RuleSetMenuState;

  constructor(deps: RuleSetMenuDeps) {
    this.#deps = deps;
    const remembered = deps.store.getItem(LAST_USED_KEY);
    const entries = deps.library.list();
    this.#currentId = (entries.find((e) => e.id === remembered) ?? entries[0]).id;
    this.#state = this.#derive();
  }

  get state(): RuleSetMenuState {
    return this.#state;
  }

  subscribe(listener: Listener): () => void {
    this.#listeners.add(listener);
    listener(this.#state);
    return () => this.#listeners.delete(listener);
  }

  connect(workspace: Workspace): void {
    this.#workspace = workspace;
    if (this.#state.current) this.#libraryIdOf.set(workspace.state.ruleSet, this.#currentId);
    workspace.subscribe((state) => {
      const id = this.#libraryIdOf.get(state.ruleSet);
      if (id === undefined || id === this.#currentId) return;
      this.#currentId = id;
      this.#remember(id);
      this.#changed();
    });
  }

  choose(id: string): void {
    if (id === this.#currentId) return;
    const entry = this.#deps.library.get(id);
    if (entry) this.#hand(entry);
  }

  create(): void {
    this.#editFresh(() => this.#deps.library.create('New rule set'));
  }

  duplicate(): void {
    const copy = this.#chooseCopy();
    if (copy) this.#say('ok', `Made “${copy.ruleSet.name}”. It’s now in your rule sets.`);
  }

  edit(): void {
    const current = this.#state.current;
    if (!current) return;
    const entry = current.readOnly ? this.#chooseCopy() : current;
    if (!entry) return;
    this.#open(entry, false);
    this.#changed();
  }

  updateDraft(ruleSet: RuleSet): void {
    if (!this.#editing) return;
    this.#editing = { ...this.#editing, draft: structuredClone(ruleSet), saveError: null, checking: false };
    this.#changed();
  }

  cancelEditing(): void {
    const editing = this.#editing;
    if (!editing) return;
    if (!sameRuleSet(editing.draft, editing.saved)) {
      this.#editing = { ...editing, discarding: true };
      this.#changed();
      return;
    }
    this.#close(false);
  }

  keepEditing(): void {
    const editing = this.#editing;
    if (!editing) return;
    if (editing.noQuestions) this.#editing = { ...editing, noQuestions: null, previewing: paperKey(editing.noQuestions[0]) };
    else if (editing.discarding) this.#editing = { ...editing, discarding: false };
    else return;
    this.#changed();
  }

  previewPaper(key: string): void {
    if (!this.#editing) return;
    this.#editing = { ...this.#editing, previewing: key };
    this.#changed();
  }

  choosePreviewOnly(source: BatchSource): void {
    if (!this.#editing) return;
    this.#editing = { ...this.#editing, previewOnly: source, previewing: PREVIEW_ONLY };
    this.#changed();
  }

  discardChanges(): void {
    if (this.#editing) this.#close(false);
  }

  async done(): Promise<void> {
    const editing = this.#editing;
    if (!editing || editing.checking) return;
    const [first] = this.#deps.library.validate(editing.id, editing.draft);
    if (first) {
      this.#editing = { ...editing, triedDone: true, fix: { field: first.field } };
      this.#changed();
      return;
    }
    this.#editing = { ...editing, triedDone: true, fix: null, checking: true };
    this.#changed();
    const failing = await this.#findingNothing(editing.draft, editing.previewOnly);
    const now = this.#editing;
    if (!now?.checking || now.draft !== editing.draft) return;
    if (failing.length) {
      this.#editing = { ...now, checking: false, noQuestions: failing };
      this.#changed();
      return;
    }
    this.#save();
  }

  saveAnyway(): void {
    if (this.#editing?.noQuestions) this.#save();
  }

  #save(): void {
    const editing = this.#editing;
    if (!editing) return;
    try {
      this.#deps.library.save(editing.id, editing.draft);
    } catch (e) {
      this.#editing = { ...editing, checking: false, noQuestions: null, saveError: messageOf(e) };
      this.#changed();
      return;
    }
    this.#close(true);
  }

  askDelete(): void {
    const current = this.#state.current;
    if (!current || current.readOnly) return;
    this.#dialog = { kind: 'delete', name: current.ruleSet.name };
    this.#changed();
  }

  confirmDelete(): void {
    if (this.#dialog?.kind !== 'delete') return;
    this.#dialog = null;
    this.#deps.library.remove(this.#currentId);
    this.#changed();
    this.#hand(this.#deps.library.list()[0]);
  }

  async copyShareLink(): Promise<void> {
    const current = this.#state.current;
    if (!current) return;
    try {
      await this.#deps.copyText(await encodeShareLink(current.ruleSet, this.#deps.shareBase));
      this.#say('ok', 'Share link copied. Anyone who opens it gets their own copy of this rule set.');
    } catch {
      this.#say('error', 'Couldn’t copy the share link. Check that this page may use the clipboard, then try again.');
    }
  }

  saveToFile(): void {
    const current = this.#state.current;
    if (!current) return;
    const bytes = new TextEncoder().encode(toFile(current.ruleSet));
    this.#deps.save({ name: ruleSetFileName(current.ruleSet), type: 'application/json', bytes });
  }

  receive(arrival: ShareLinkArrival): void {
    if (arrival.status === 'shared') this.#offer(arrival.ruleSet, true);
    if (arrival.status === 'broken') this.#say('error', arrival.message);
  }

  openImport(): void {
    this.#dialog = { kind: 'import', incoming: null, shared: false, clash: null, error: null };
    this.#changed();
  }

  async readImport(text: string): Promise<void> {
    try {
      this.#offer(await fromAny(text), false);
    } catch (e) {
      if (this.#dialog?.kind === 'import') this.#dialog = { ...this.#dialog, error: messageOf(e) };
      this.#changed();
    }
  }

  saveImport(onNameTaken: OnNameTaken = 'keep-both'): void {
    const dialog = this.#dialog;
    if (dialog?.kind !== 'import' || !dialog.incoming) return;
    try {
      const entry = this.#deps.library.import(dialog.incoming, onNameTaken);
      this.#dialog = null;
      this.#message = { tone: 'ok', text: `Saved “${entry.ruleSet.name}”.` };
      this.#changed();
      this.#hand(entry);
    } catch (e) {
      this.#dialog = { ...dialog, error: messageOf(e) };
      this.#changed();
    }
  }

  closeDialog(): void {
    this.#dialog = null;
    this.#changed();
  }

  dismissMessage(): void {
    this.#message = null;
    this.#changed();
  }

  #editFresh(make: () => LibraryEntry): void {
    try {
      this.#open(make(), true);
    } catch (e) {
      this.#message = { tone: 'error', text: messageOf(e) };
    }
    this.#changed();
  }

  #open(entry: LibraryEntry, fresh: boolean): void {
    this.#editing = {
      id: entry.id,
      fresh,
      saved: entry.ruleSet,
      draft: structuredClone(entry.ruleSet),
      discarding: false,
      saveError: null,
      triedDone: false,
      fix: null,
      checking: false,
      noQuestions: null,
      previewOnly: null,
      previewing: null,
    };
  }

  async #findingNothing(ruleSet: RuleSet, previewOnly: BatchSource | null): Promise<PreviewPaper[]> {
    const papers = withPreviewOnly(previewPapers(this.#workspace?.state.rows ?? []), previewOnly);
    const request = { ruleSet, options: optionsFrom(ruleSet), edits: {} };
    const findsNothing = async ({ source }: PreviewPaper) => {
      try {
        const { plan } = await this.#deps.build(new Uint8Array(await source.arrayBuffer()), request);
        return plan.status !== 'ok' || plan.questions.length === 0;
      } catch {
        return true;
      }
    };
    const failing: PreviewPaper[] = [];
    for (const paper of papers) if (await findsNothing(paper)) failing.push(paper);
    return failing;
  }

  #close(saved: boolean): void {
    const editing = this.#editing;
    this.#editing = null;
    if (!editing) return;
    const entry = this.#deps.library.get(editing.id);
    if (saved && entry) this.#hand(entry);
    else if (editing.fresh && entry) this.#deps.library.remove(editing.id);
    this.#changed();
  }

  #chooseCopy(): LibraryEntry | null {
    try {
      const copy = this.#deps.library.copy(this.#currentId);
      this.#libraryIdOf.set(copy.ruleSet, copy.id);
      this.#currentId = copy.id;
      this.#remember(copy.id);
      this.#workspace?.setRuleSet(copy.ruleSet);
      this.#changed();
      return copy;
    } catch (e) {
      this.#say('error', messageOf(e));
      return null;
    }
  }

  #offer(ruleSet: RuleSet, shared: boolean): void {
    const library = this.#deps.library;
    const taken = library.findByName(ruleSet.name);
    const clash = taken
      ? { name: taken.ruleSet.name, keepBothName: library.uniqueName(ruleSet.name.trim()), canReplace: !taken.readOnly }
      : null;
    this.#dialog = { kind: 'import', incoming: ruleSet, shared, clash, error: null };
    this.#message = null;
    this.#changed();
  }

  #say(tone: MenuMessage['tone'], text: string): void {
    this.#message = { tone, text };
    this.#changed();
  }

  #hand(entry: LibraryEntry): void {
    this.#libraryIdOf.set(entry.ruleSet, entry.id);
    void this.#workspace?.pickRuleSet(entry.ruleSet);
  }

  #remember(id: string): void {
    try {
      this.#deps.store.setItem(LAST_USED_KEY, id);
    } catch {
    }
  }

  #changed(): void {
    this.#state = this.#derive();
    for (const listener of this.#listeners) listener(this.#state);
  }

  #derive(): RuleSetMenuState {
    const entries = this.#deps.library.list();
    return {
      own: entries.filter((e) => !e.readOnly),
      starters: entries.filter((e) => e.readOnly),
      current: entries.find((e) => e.id === this.#currentId) ?? null,
      dialog: this.#dialog,
      message: this.#message,
      editing: this.#editing && editingOf(this.#editing),
    };
  }
}

const editingOf = ({ fresh: _, saved, ...session }: Session): Editing => ({
  ...session,
  dirty: !sameRuleSet(session.draft, saved),
});

const sameRuleSet = (a: RuleSet, b: RuleSet) => canonical(a) === canonical(b);

const canonical = (ruleSet: RuleSet) =>
  JSON.stringify(ruleSet, (_, value: unknown) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)))
      : value,
  );

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));
