import { buildItem, checkBatchSize, runBatch, zipWorksheets, type BatchItem, type BatchSource, type BatchZip } from '../batch';
import { hasEdits } from '../engine/editorEdits';
import type { BoundaryMove, EdgeStep } from '../engine/boundaries';
import type { BuildRequest, BuildResult, EditorEdits, PagePosition, Plan, QuestionId, RejectedCandidate, RuleSet, WorksheetOptions } from '../engine';
import type { EdgeNudge, PlacedEdge } from './edgePositions';
import { changeQuestion, edgesStillPlaced, markAt, moveEdge, nudgeEdge, promoteMatch, rename, stepEdge, withCurrentQuestions, type CurrentQuestions, type EdgeChange, type EditWithoutEdges, type MarkPreview, type QuestionsChange } from './questionChanges';
import { FAILURES, ROW_STATUSES, STATUS_WORDS, downloadCaption, plural, rerunMessage, startOverWords, type Failure, type PaperStatus, type RowStatus } from './words';

export type BuildWorksheet = (sourcePdf: Uint8Array, request: BuildRequest) => Promise<BuildResult>;

export interface SavedFile {
  name: string;
  type: string;
  bytes: Uint8Array;
}

export interface WorkspaceDeps {
  build: BuildWorksheet;
  save: (file: SavedFile) => void;
  ruleSet: RuleSet;
  options: WorksheetOptions;
  zip?: (items: readonly BatchItem[], date: Date) => Promise<BatchZip>;
  now?: () => Date;
}

export interface Row {
  id: number;
  name: string;
  source: BatchSource;
  item: BatchItem | null;
  edits: EditorEdits;
  rebuilding: boolean;
  status: RowStatus;
  failure: Failure | null;
  note: string;
}

export interface RowGroup {
  status: PaperStatus;
  heading: string;
  rows: number[];
}

export interface Progress {
  done: number;
  total: number;
}

export type View = 'worksheet' | 'source';

export interface Selection {
  paper: number | null;
  question: QuestionId | null;
  view: View;
}

export interface DownloadPlan {
  included: number;
  total: number;
  label: string;
  caption: string;
  skipLine: string | null;
  format: 'pdf' | 'zip';
  disabledReason: string | null;
  failed: boolean;
}

export interface PendingRerun {
  ruleSet: RuleSet;
  papers: number;
}

export type RuleSetSetting = keyof RuleSet['defaults'];

export type BatchChanges = Record<RuleSetSetting, boolean>;

export const NO_BATCH_CHANGES: BatchChanges = { workingSpace: false, keepFrontMatter: false };

export interface WorkspaceState {
  screen: 'setup' | 'workspace';
  ruleSet: RuleSet;
  options: WorksheetOptions;
  changed: BatchChanges;
  rows: readonly Row[];
  progress: Progress | null;
  counts: Record<PaperStatus, number>;
  groups: RowGroup[];
  selection: Selection;
  currentPlan: Plan | null;
  placedEdges: readonly PlacedEdge[];
  download: DownloadPlan;
  refusal: string | null;
  hasEdits: boolean;
  canUndoEdit: boolean;
  removed: { name: string } | null;
  rebuilding: number;
  rerun: PendingRerun | null;
  startOver: readonly string[] | null;
  message: string | null;
}

type Listener = (state: WorkspaceState) => void;

const UNDO_MS = 6000;
export const MESSAGE_MS = 10_000;

interface Settings {
  ruleSet: RuleSet;
  options: WorksheetOptions;
}

interface Built {
  settings: Settings;
  edits: EditorEdits;
}

interface CurrentPlan {
  rowId: number;
  edits: EditorEdits;
  plan: Plan;
}

interface BatchRun {
  abort: AbortController;
  done: number;
  total: number;
  building: Settings | null;
}

interface Removal {
  row: Row;
  index: number;
}

interface UndoClock {
  left: number;
  since: number;
  timer?: ReturnType<typeof setTimeout>;
}

const NO_PLACED_EDGES: readonly PlacedEdge[] = [];
const NOTHING_SELECTED: Selection = { paper: null, question: null, view: 'worksheet' };

export class Workspace {
  #deps: WorkspaceDeps;
  #listeners = new Set<Listener>();
  #rows: Row[] = [];
  #nextId = 1;
  #ruleSet: RuleSet;
  #options: WorksheetOptions;
  #batchSettings: Settings | null = null;
  #builtWith = new Map<number, Built>();
  #editHistory = new Map<number, readonly EditorEdits[]>();
  #currentPlan: CurrentPlan | null = null;
  #placedEdges = new WeakMap<EditorEdits, readonly PlacedEdge[]>();
  #lookedRight = new Set<number>();
  #rebuildLoop = false;
  #rebuildsDone = Promise.resolve();
  #run: BatchRun | null = null;
  #opened = false;
  #selection: Selection = NOTHING_SELECTED;
  #refusal: string | null = null;
  #zipping = false;
  #zipFailed = false;
  #rerun: PendingRerun | null = null;
  #askingStartOver = false;
  #message: string | null = null;
  #messageTimer?: ReturnType<typeof setTimeout>;
  #removed: Removal[] = [];
  #undoClock: UndoClock | null = null;
  #state: WorkspaceState;

  constructor(deps: WorkspaceDeps) {
    this.#deps = deps;
    this.#ruleSet = deps.ruleSet;
    this.#options = { ...deps.options };
    this.#state = this.#derive();
  }

  get state(): WorkspaceState {
    return this.#state;
  }

  subscribe(listener: Listener): () => void {
    this.#listeners.add(listener);
    listener(this.#state);
    return () => this.#listeners.delete(listener);
  }

  setRuleSet(ruleSet: RuleSet): void {
    this.#ruleSet = ruleSet;
    this.#changed();
  }

  setOptions(options: WorksheetOptions): void {
    if (sameOptions(options, this.#options)) return;
    this.#options = { ...options };
    if (this.#batchSettings) {
      this.#batchSettings = { ...this.#batchSettings, options: { ...options } };
      void this.#rebuildStale();
    }
    this.#changed();
  }

  reset(setting: RuleSetSetting): void {
    this.setOptions({ ...this.#options, [setting]: this.#ruleSet.defaults[setting] });
  }

  async pickRuleSet(ruleSet: RuleSet): Promise<void> {
    if (this.#opened && this.#state.hasEdits) {
      this.#rerun = { ruleSet, papers: this.#rows.length };
      return this.#changed();
    }
    await this.#rerunWith(ruleSet);
  }

  async confirmRerun(): Promise<void> {
    if (this.#rerun) await this.#rerunWith(this.#rerun.ruleSet);
  }

  dismissMessage(): void {
    this.#showMessage(null);
    this.#changed();
  }

  cancelRerun(): void {
    this.#rerun = null;
    this.#changed();
  }

  async add(files: readonly BatchSource[]): Promise<void> {
    if (files.length === 0 || this.#run) return;
    this.#refusal = checkBatchSize([...this.#rows.map((r) => r.source), ...files]);
    if (this.#refusal) return this.#changed();

    if (this.#rows.length === 0) {
      this.#forgetRemoved();
      this.#showMessage(null);
      this.#batchSettings = { ruleSet: this.#ruleSet, options: { ...this.#options } };
    }
    const added = files.map((source) => this.#newRow(source));
    this.#rows = [...this.#rows, ...added];
    await this.#runRows(added);
  }

  async #rerunWith(ruleSet: RuleSet): Promise<void> {
    this.#rerun = null;
    this.#options = followDefaults(this.#options, this.#ruleSet, ruleSet);
    this.#ruleSet = ruleSet;
    if (this.#rows.length === 0) return this.#changed();
    this.#showMessage(rerunMessage(this.#rows.length, ruleSet.name));
    this.#run?.abort.abort();
    this.#forgetRemoved();
    this.#selection = { ...NOTHING_SELECTED, paper: this.#selection.paper };
    this.#batchSettings = { ruleSet, options: { ...this.#options } };
    this.#builtWith.clear();
    this.#editHistory.clear();
    this.#lookedRight.clear();
    this.#rows = this.#rows.map((r) => this.#newRow(r.source));
    await this.#runRows(this.#rows);
  }

  async #runRows(rows: readonly Row[]): Promise<void> {
    const run: BatchRun = { abort: new AbortController(), done: 0, total: rows.length, building: null };
    this.#run = run;
    this.#zipFailed = false;
    this.#changed();

    const build = (bytes: Uint8Array) => {
      run.building = this.#batchSettings!;
      return this.#deps.build(bytes, { ...run.building, edits: {} });
    };
    await runBatch(rows.map((r) => r.source), build, {
      signal: run.abort.signal,
      onProgress: ({ current }) => this.#updateRow(rows[current - 1].id, { status: 'working', note: STATUS_WORDS.finding.label }),
      onItem: (item, index) => {
        run.done++;
        this.#builtWith.set(rows[index].id, { settings: run.building!, edits: rows[index].edits });
        this.#updateRow(rows[index].id, finished(item));
      },
    });
    if (this.#run !== run) return;
    this.#run = null;
    this.#changed();
    void this.#rebuildStale();
  }

  cancel(): void {
    if (!this.#run) return;
    this.#clearBatch();
  }

  askStartOver(): void {
    if (!this.#opened) return;
    this.#askingStartOver = true;
    this.#changed();
  }

  keepWorking(): void {
    this.#askingStartOver = false;
    this.#changed();
  }

  startOver(): void {
    this.#askingStartOver = false;
    this.#rerun = null;
    this.#showMessage(null);
    this.#refusal = null;
    this.#zipFailed = false;
    this.#clearBatch();
  }

  #clearBatch(): void {
    this.#run?.abort.abort();
    this.#run = null;
    this.#forgetRemoved();
    this.#rows = [];
    this.#options = { ...this.#options, ...this.#ruleSet.defaults };
    this.#batchSettings = null;
    this.#builtWith.clear();
    this.#editHistory.clear();
    this.#lookedRight.clear();
    this.#opened = false;
    this.#selection = NOTHING_SELECTED;
    this.#changed();
  }

  open(paper: number): void {
    const row = this.#rows[paper];
    if (!row || row.status === 'waiting' || row.status === 'working') return;
    this.#open(paper);
    this.#changed();
  }

  remove(paper: number): void {
    const row = this.#rows[paper];
    if (!row || row.status === 'waiting' || row.status === 'working') return;
    const wasOpen = this.#selection.paper === paper;
    const listed = groupRows(this.#rows).flatMap((group) => group.rows);
    const at = listed.indexOf(paper);
    const open = wasOpen ? (listed[at + 1] ?? listed[at - 1]) : this.#selection.paper;
    const openRow = open === null || open === undefined ? null : this.#rows[open];
    this.#rows = this.#rows.filter((r) => r.id !== row.id);
    this.#removed = [...this.#removed, { row, index: paper }];
    clearTimeout(this.#undoClock?.timer);
    this.#undoClock = { left: UNDO_MS, since: 0 };
    this.#startUndoClock();
    if (this.#rows.length === 0) {
      this.#opened = false;
      this.#selection = NOTHING_SELECTED;
    } else if (openRow) {
      const index = this.#rows.indexOf(openRow);
      this.#selection = wasOpen ? { ...NOTHING_SELECTED, paper: index } : { ...this.#selection, paper: index };
    }
    this.#changed();
  }

  undo(): void {
    const removed = this.#removed.at(-1);
    if (!removed) return;
    this.#removed = this.#removed.slice(0, -1);
    if (this.#removed.length === 0) this.#forgetRemoved();
    const index = Math.min(removed.index, this.#rows.length);
    this.#rows = [...this.#rows.slice(0, index), removed.row, ...this.#rows.slice(index)];
    if (this.#opened) this.#open(index);
    this.#changed();
    void this.#rebuildStale();
  }

  looksRight(paper: number): void {
    const row = this.#rows[paper];
    if (row?.status !== 'worksheet-needs-check') return;
    this.#lookedRight.add(row.id);
    this.#updateRow(row.id, { status: 'ready' });
  }

  pauseUndo(): void {
    const clock = this.#undoClock;
    if (!clock?.timer) return;
    clearTimeout(clock.timer);
    clock.timer = undefined;
    clock.left -= Date.now() - clock.since;
  }

  resumeUndo(): void {
    if (this.#undoClock && !this.#undoClock.timer) this.#startUndoClock();
  }

  dismissUndo(): void {
    this.#forgetRemoved();
    this.#changed();
  }

  #startUndoClock(): void {
    const clock = this.#undoClock!;
    clock.since = Date.now();
    clock.timer = setTimeout(() => this.dismissUndo(), clock.left);
  }

  #showMessage(message: string | null): void {
    clearTimeout(this.#messageTimer);
    this.#message = message;
    if (message) this.#messageTimer = setTimeout(() => this.dismissMessage(), MESSAGE_MS);
  }

  #forgetRemoved(): void {
    clearTimeout(this.#undoClock?.timer);
    this.#undoClock = null;
    this.#removed = [];
  }

  selectQuestion(question: string | null): void {
    this.#selection = { ...this.#selection, question };
    this.#changed();
  }

  showView(view: View): void {
    this.#selection = { ...this.#selection, view };
    this.#changed();
  }

  mark(at: PagePosition): boolean {
    return this.#changeQuestions((current) => markAt(current, at)) !== null;
  }

  previewMark(at: PagePosition): MarkPreview | null {
    const current = this.#currentQuestions();
    return current && markAt(current, at);
  }

  moveEdge(move: BoundaryMove): EdgeChange | null {
    return this.#changeQuestions((current) => moveEdge(current, move));
  }

  previewMove(move: BoundaryMove): EdgeChange | null {
    return this.#unlessRefused((current) => moveEdge(current, move));
  }

  nudgeEdge(edgeNudge: EdgeNudge): EdgeChange | null {
    const current = this.#currentQuestions();
    const nudged = current && nudgeEdge(current, edgeNudge);
    if (!nudged) return null;
    if (nudged.edits === current.edits) {
      this.#placedEdges.set(nudged.edits, nudged.placedEdges);
      this.#changed();
      return null;
    }
    this.#applyChange(nudged.edits, nudged.placedEdges);
    return nudged;
  }

  stepEdge(step: EdgeStep): EdgeChange | null {
    return this.#changeQuestions((current) => stepEdge(current, step));
  }

  canStep(step: EdgeStep): boolean {
    return this.#unlessRefused((current) => stepEdge(current, step)) !== null;
  }

  promote(match: RejectedCandidate): boolean {
    const promotion = this.#changeQuestions((current) => promoteMatch(current, match));
    if (promotion) this.selectQuestion(promotion.newQuestion);
    return promotion !== null;
  }

  changeQuestion(question: QuestionId, change: EditWithoutEdges): boolean {
    return this.#changeQuestions((current) => changeQuestion(current, question, change)) !== null;
  }

  rename(question: QuestionId, name: string): boolean {
    return this.#changeQuestions((current) => rename(current, question, name)) !== null;
  }

  #changeQuestions<Change extends QuestionsChange>(change: (current: CurrentQuestions) => Change): Change | null {
    const changed = this.#unlessRefused(change);
    if (changed) this.#applyChange(changed.edits, this.#state.placedEdges);
    return changed;
  }

  #applyChange(edits: EditorEdits, placedEdges: readonly PlacedEdge[]): void {
    this.#placedEdges.set(edits, edgesStillPlaced(this.#state.currentPlan!, edits, placedEdges));
    void this.#pushEdits(this.#openRow()!, edits);
  }

  #unlessRefused<Change extends QuestionsChange>(change: (current: CurrentQuestions) => Change): Change | null {
    const current = this.#currentQuestions();
    const changed = current && change(current);
    return changed?.edits === current?.edits ? null : changed;
  }

  #currentQuestions(): CurrentQuestions | null {
    const row = this.#openRow();
    const { currentPlan: plan, placedEdges, selection } = this.#state;
    return row && plan ? { plan, edits: row.edits, selected: selection.question, placedEdges } : null;
  }

  async #pushEdits(row: Row, edits: EditorEdits): Promise<void> {
    this.#editHistory.set(row.id, [...this.#historyOf(row), row.edits]);
    await this.#edit(row, edits);
  }

  async undoEdit(paper: number): Promise<void> {
    const row = this.#rows[paper];
    const history = row ? this.#historyOf(row) : [];
    if (!editable(row) || !this.#batchSettings || history.length === 0) return;
    this.#editHistory.set(row.id, history.slice(0, -1));
    await this.#edit(row, history.at(-1)!);
  }

  async #edit(row: Row, edits: EditorEdits): Promise<void> {
    this.#updateRow(row.id, { edits });
    await this.#rebuildStale();
  }

  #placedEdgesOf(row: Row | undefined): readonly PlacedEdge[] {
    return (row && this.#placedEdges.get(row.edits)) ?? NO_PLACED_EDGES;
  }

  #historyOf(row: Row): readonly EditorEdits[] {
    return this.#editHistory.get(row.id) ?? [];
  }

  async replace(paper: number, source: BatchSource): Promise<void> {
    const row = this.#rows[paper];
    if (!row || !this.#batchSettings || row.rebuilding) return;
    this.#refusal = checkBatchSize([...this.#rows.filter((r) => r !== row).map((r) => r.source), source]);
    if (this.#refusal) return this.#changed();
    const settings = this.#batchSettings;
    const fresh = { name: source.name, source, item: null, edits: {}, failure: null };
    this.#editHistory.delete(row.id);
    this.#lookedRight.delete(row.id);
    this.#updateRow(row.id, { ...fresh, status: 'working', note: STATUS_WORDS.finding.label, rebuilding: true });
    const item = await buildItem(source, (bytes) => this.#deps.build(bytes, { ...settings, edits: {} }));
    if (!this.#rows.some((r) => r.id === row.id)) return;
    this.#builtWith.set(row.id, { settings, edits: fresh.edits });
    this.#updateRow(row.id, { ...finished(item), rebuilding: false });
    void this.#rebuildStale();
  }

  async #rebuildStale(): Promise<void> {
    const stale = (r: Row) => this.#stale(r);
    if (this.#rows.some(stale)) {
      this.#rows = this.#rows.map((r) => (stale(r) ? { ...r, rebuilding: true } : r));
      this.#changed();
    }
    if (this.#rebuildLoop) return;
    this.#rebuildLoop = true;
    this.#rebuildsDone = this.#rebuildEachStale();
    await this.#rebuildsDone;
  }

  async #rebuildEachStale(): Promise<void> {
    const stale = (r: Row) => this.#stale(r);
    for (let row = this.#rows.find(stale); row; row = this.#rows.find(stale)) {
      const settings = this.#batchSettings!;
      const { id, edits, item } = row;
      const rebuilt = await buildItem(row.source, (bytes) => this.#deps.build(bytes, { ...settings, edits, previousPlan: item!.plan ?? undefined }));
      if (!this.#rows.some((r) => r.id === id)) continue;
      this.#builtWith.set(id, { settings, edits });
      const current = this.#rows.find((r) => r.id === id)!;
      const change = this.#rebuilt(current, rebuilt);
      this.#updateRow(id, { ...change, rebuilding: stale({ ...current, ...change }) });
    }
    this.#rebuildLoop = false;
  }

  #stale(row: Row): boolean {
    const built = this.#builtWith.get(row.id);
    return !!built && !!row.item && (built.edits !== row.edits || this.#settingsChanged(row));
  }

  #settingsChanged(row: Row): boolean {
    return hasWorksheet(row) && this.#builtWith.get(row.id)?.settings !== this.#batchSettings;
  }

  #holdsDownload(row: Row): boolean {
    return row.rebuilding && (!row.item || this.#settingsChanged(row));
  }

  #rebuilt(row: Row, item: BatchItem): Partial<Row> {
    const change = finished(item);
    if (change.failure) return change;
    if (this.#lookedRight.has(row.id)) return { ...change, status: 'ready' };
    if (ROW_STATUSES[row.status].status === 'needs-check') return { ...change, status: 'worksheet-needs-check' };
    return change;
  }

  async #rebuiltWorksheets(): Promise<BatchItem[]> {
    if (this.#state.download.disabledReason) return [];
    await this.#rebuildsDone;
    if (this.#state.download.disabledReason) return [];
    return this.#rows.filter(included).map((r) => r.item!);
  }

  async download(): Promise<void> {
    const items = await this.#rebuiltWorksheets();
    if (items.length === 0) return;
    if (items.length === 1) return this.#savePdf(items[0]);
    this.#zipping = true;
    this.#zipFailed = false;
    this.#changed();
    try {
      const zip = await (this.#deps.zip ?? zipWorksheets)(items, this.#deps.now?.() ?? new Date());
      this.#deps.save({ name: zip.fileName, type: 'application/zip', bytes: zip.bytes });
    } catch {
      this.#zipFailed = true;
    } finally {
      this.#zipping = false;
      this.#changed();
    }
  }

  downloadOne(paper: number): void {
    const row = this.#rows[paper];
    if (row && included(row) && !row.rebuilding) this.#savePdf(row.item!);
  }

  async downloadSeparately(): Promise<void> {
    const items = await this.#rebuiltWorksheets();
    if (items.length === 0) return;
    for (const item of items) this.#savePdf(item);
    this.dismissDownloadError();
  }

  dismissDownloadError(): void {
    this.#zipFailed = false;
    this.#changed();
  }

  #savePdf(item: BatchItem): void {
    this.#deps.save({ name: item.name, type: 'application/pdf', bytes: item.worksheetPdf! });
  }

  #newRow(source: BatchSource): Row {
    return { id: this.#nextId++, name: source.name, source, item: null, edits: {}, rebuilding: false, status: 'waiting', failure: null, note: STATUS_WORDS.finding.label };
  }

  #open(paper: number): void {
    this.#opened = true;
    this.#selection = { ...NOTHING_SELECTED, paper };
  }

  #updateRow(id: number, change: Partial<Row>): void {
    this.#rows = this.#rows.map((r) => (r.id === id ? { ...r, ...change } : r));
    this.#changed();
  }

  #changed(): void {
    this.#state = this.#derive();
    for (const listener of this.#listeners) listener(this.#state);
  }

  #derive(): WorkspaceState {
    const rows = this.#rows;
    const counts = { ready: 0, finding: 0, 'needs-check': 0, 'cant-open': 0 };
    for (const row of rows) counts[ROW_STATUSES[row.status].status]++;
    const run = this.#run;
    const edited = rows.some((r) => hasEdits(r.edits));
    const lastRemoved = this.#removed.at(-1);
    return {
      screen: this.#opened ? 'workspace' : 'setup',
      ruleSet: this.#ruleSet,
      options: this.#options,
      changed: changesFrom(this.#options, this.#ruleSet),
      rows,
      progress: run ? { done: run.done, total: run.total } : null,
      counts,
      groups: groupRows(rows),
      selection: this.#selection,
      currentPlan: this.#planWithCurrentQuestions(),
      placedEdges: this.#placedEdgesOf(this.#openRow()),
      download: this.#downloadPlan(),
      refusal: this.#refusal,
      hasEdits: edited,
      canUndoEdit: this.#canUndoOpenPaper(),
      removed: lastRemoved ? { name: lastRemoved.row.name } : null,
      rebuilding: rows.filter((r) => this.#holdsDownload(r)).length,
      rerun: this.#rerun,
      startOver: this.#askingStartOver ? startOverWords(rows.length, edited) : null,
      message: this.#message,
    };
  }

  #openRow(): Row | undefined {
    const paper = this.#selection.paper;
    return paper === null ? undefined : this.#rows[paper];
  }

  #canUndoOpenPaper(): boolean {
    const row = this.#openRow();
    return !!row && this.#historyOf(row).length > 0;
  }

  #planWithCurrentQuestions(): Plan | null {
    const row = this.#openRow();
    const built = editable(row) ? row.item?.plan : null;
    if (!row || !built?.layout) return null;
    const { id, edits } = row;
    const known = this.#currentPlan;
    if (known?.rowId !== id || known.edits !== edits) this.#currentPlan = { rowId: id, edits, plan: withCurrentQuestions(built, edits) };
    return this.#currentPlan!.plan;
  }

  #downloadPlan(): DownloadPlan {
    const total = this.#rows.length;
    const includedCount = this.#rows.filter(included).length;
    return {
      included: includedCount,
      total,
      label: downloadLabel(includedCount, total),
      caption: downloadCaption(includedCount),
      skipLine: skipLine(this.#rows.filter((r) => !included(r))),
      format: includedCount === 1 ? 'pdf' : 'zip',
      disabledReason: this.#disabledReason(includedCount),
      failed: this.#zipFailed,
    };
  }

  #disabledReason(includedCount: number): string | null {
    if (this.#rows.some((r) => this.#holdsDownload(r))) return 'Download waits until the worksheets are rebuilt.';
    if (this.#zipping) return 'Making the ZIP file…';
    if (includedCount === 0) return 'No worksheets to download yet.';
    return null;
  }
}

function changesFrom(options: WorksheetOptions, ruleSet: RuleSet): BatchChanges {
  return { workingSpace: options.workingSpace !== ruleSet.defaults.workingSpace, keepFrontMatter: options.keepFrontMatter !== ruleSet.defaults.keepFrontMatter };
}

function followDefaults(options: WorksheetOptions, from: RuleSet, to: RuleSet): WorksheetOptions {
  const changed = changesFrom(options, from);
  return {
    ...options,
    workingSpace: changed.workingSpace ? options.workingSpace : to.defaults.workingSpace,
    keepFrontMatter: changed.keepFrontMatter ? options.keepFrontMatter : to.defaults.keepFrontMatter,
  };
}

function sameOptions(a: WorksheetOptions, b: WorksheetOptions): boolean {
  return a.workingSpace === b.workingSpace && a.workingSpaceStyle === b.workingSpaceStyle && a.keepFrontMatter === b.keepFrontMatter;
}

function finished(item: BatchItem): Partial<Row> {
  const failure = failureOf(item);
  if (failure) return { item, failure, status: FAILURES[failure].status, note: FAILURES[failure].reason };
  const plan = item.plan!;
  if (plan.warnings.length) return { item, failure: null, status: 'worksheet-needs-check', note: plan.warnings.map((w) => w.message).join(' ') };
  const parts = [plural(plan.questions.filter((q) => !q.discarded).length, 'question', 'questions')];
  if (plan.status !== 'ok') parts.push('marked by hand');
  return { item, failure: null, status: 'ready', note: parts.join(' · ') };
}

function failureOf(item: BatchItem): Failure | null {
  const plan = item.plan;
  if (item.error || !plan) return 'unknown';
  if (plan.status === 'invalid') return plan.invalidReason ?? 'unknown';
  if (item.worksheetPdf) return null;
  if (plan.status === 'unreadable') return 'unreadable';
  if (plan.status === 'no-questions') return 'no-questions';
  return 'unknown';
}

function groupRows(rows: readonly Row[]): RowGroup[] {
  const order = ['needs-check', 'cant-open', 'ready', 'finding'] as const;
  return order
    .map((status) => ({
      status,
      heading: STATUS_WORDS[status].label,
      rows: rows.flatMap((row, i) => (ROW_STATUSES[row.status].status === status ? [i] : [])),
    }))
    .filter((group) => group.rows.length > 0);
}

function editable(row: Row | undefined): row is Row {
  return !!row?.item && row.status !== 'cant-open';
}

function hasWorksheet(row: Row): boolean {
  return !!row.item?.worksheetPdf;
}

function included(row: Row): boolean {
  return row.status === 'ready' && hasWorksheet(row);
}

function downloadLabel(included: number, total: number): string {
  if (included < total) return `Download ${included} of ${total}`;
  return included === 1 ? 'Download worksheet' : `Download ${included} worksheets`;
}

function skipLine(skipped: readonly Row[]): string | null {
  const shownAs = (status: PaperStatus) => skipped.filter((r) => ROW_STATUSES[r.status].status === status).length;
  const check = shownAs('needs-check');
  const broken = shownAs('cant-open');
  const parts = [
    check ? `${plural(check, 'paper that needs', 'papers that need')} a check` : '',
    broken ? `${plural(broken, 'file', 'files')} Margin can’t open` : '',
  ].filter(Boolean);
  return parts.length ? `Download skips ${parts.join(', and ')}.` : null;
}
