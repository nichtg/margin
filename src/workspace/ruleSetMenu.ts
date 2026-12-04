import type { RuleSet } from '../engine';
import { encodeShareLink, fromAny, ruleSetFileName, toFile } from '../ruleSets/codec';
import type { KeyValueStore, LibraryEntry, RuleSetLibrary } from '../ruleSets/library';
import type { ShareLinkArrival } from '../ruleSets/shareLinkArrival';
import type { SavedFile, Workspace } from './workspace';

// Where the id of the rule set chosen last is kept between visits.
export const LAST_USED_KEY = 'margin.lastRuleSet';

export interface RuleSetMenuDeps {
  library: RuleSetLibrary;
  // Keeps the last-used rule set's id.
  store: KeyValueStore;
  copyText: (text: string) => Promise<void>;
  save: (file: SavedFile) => void;
  // The page Share Links open; defaults to this page.
  shareBase?: string;
}

// An imported rule set whose name one already in the library uses.
export interface NameClash {
  name: string;
  // The name "Keep both" saves the import under.
  keepBothName: string;
  // False when the clash is with a starter, which can't be replaced.
  canReplace: boolean;
}

export type OnNameTaken = 'keep-both' | 'replace';

// The import dialog: empty for the student to paste or pick a file, then showing what it read.
export interface ImportDialog {
  kind: 'import';
  incoming: RuleSet | null;
  // True when the rule set came from the Share Link this page was opened with.
  shared: boolean;
  clash: NameClash | null;
  error: string | null;
}

// Delete asks first, in a dialog naming the rule set.
export interface DeleteDialog {
  kind: 'delete';
  name: string;
}

export type MenuDialog = ImportDialog | DeleteDialog;

// The rule set open in the editor, and whether it was made just for this edit.
export interface Editing {
  id: string;
  fresh: boolean;
}

export interface MenuMessage {
  tone: 'ok' | 'error';
  text: string;
}

export interface RuleSetMenuState {
  own: readonly LibraryEntry[];
  starters: readonly LibraryEntry[];
  // The rule set the workspace uses, or null when it has been deleted.
  current: LibraryEntry | null;
  dialog: MenuDialog | null;
  // One line about the last action, or null.
  message: MenuMessage | null;
  editing: Editing | null;
}

type Listener = (state: RuleSetMenuState) => void;

// The rule set chip's menu: the student's rule sets and the starters, and what can be done to them.
// Choosing one hands it to the workspace, which decides whether the batch re-runs now or asks first.
export class RuleSetMenu {
  #deps: RuleSetMenuDeps;
  #listeners = new Set<Listener>();
  #currentId: string;
  // Which library entry each rule set handed to the workspace came from.
  #handedOut = new WeakMap<RuleSet, string>();
  #workspace: Workspace | null = null;
  #dialog: MenuDialog | null = null;
  #message: MenuMessage | null = null;
  #editing: Editing | null = null;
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

  // Follows the workspace, so the menu shows the rule set its batch really uses.
  connect(workspace: Workspace): void {
    this.#workspace = workspace;
    if (this.#state.current) this.#handedOut.set(workspace.state.ruleSet, this.#currentId);
    workspace.subscribe((state) => {
      const id = this.#handedOut.get(state.ruleSet);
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

  // Makes a rule set with the first starter's rules and opens it in the editor.
  create(): void {
    this.#editFresh(() => this.#deps.library.create('New rule set'));
  }

  // Saves a copy of the current rule set and opens it in the editor; it is chosen once saved there.
  duplicate(): void {
    this.#editFresh(() => this.#deps.library.copy(this.#currentId));
  }

  // Opens the current rule set in the editor; starters can't be edited.
  edit(): void {
    if (!this.#state.current || this.#state.current.readOnly) return;
    this.#editing = { id: this.#currentId, fresh: false };
    this.#changed();
  }

  // The editor closed. A saved rule set is chosen (re-running the batch); a new one cancelled is removed.
  editorClosed(saved: boolean): void {
    const editing = this.#editing;
    this.#editing = null;
    if (!editing) return;
    const entry = this.#deps.library.get(editing.id);
    if (saved && entry) this.#hand(entry);
    else if (editing.fresh && entry) this.#deps.library.remove(editing.id);
    this.#changed();
  }

  askDelete(): void {
    const current = this.#state.current;
    if (!current || current.readOnly) return;
    this.#dialog = { kind: 'delete', name: current.ruleSet.name };
    this.#changed();
  }

  // Deletes the current rule set and goes back to the first starter.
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

  // Offers the rule set from the Share Link this page was opened with, or says why the link is broken.
  receive(arrival: ShareLinkArrival): void {
    if (arrival.status === 'shared') this.#offer(arrival.ruleSet, true);
    if (arrival.status === 'broken') this.#say('error', arrival.message);
  }

  openImport(): void {
    this.#dialog = { kind: 'import', incoming: null, shared: false, clash: null, error: null };
    this.#changed();
  }

  // Reads a pasted Share Link or the contents of a rule set file into the import dialog.
  async readImport(text: string): Promise<void> {
    try {
      this.#offer(await fromAny(text), false);
    } catch (e) {
      if (this.#dialog?.kind === 'import') this.#dialog = { ...this.#dialog, error: messageOf(e) };
      this.#changed();
    }
  }

  // Saves the rule set in the import dialog and chooses it; a name clash is settled by `onNameTaken`.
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
      const entry = make();
      this.#editing = { id: entry.id, fresh: true };
    } catch (e) {
      this.#message = { tone: 'error', text: messageOf(e) };
    }
    this.#changed();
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
    this.#handedOut.set(entry.ruleSet, entry.id);
    void this.#workspace?.pickRuleSet(entry.ruleSet);
  }

  #remember(id: string): void {
    try {
      this.#deps.store.setItem(LAST_USED_KEY, id);
    } catch {
      // Remembering the choice is a nicety; ignore storage that refuses it.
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
      editing: this.#editing,
    };
  }
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));
