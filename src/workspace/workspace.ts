import { buildItem, checkBatchSize, runBatch, zipWorksheets, type BatchItem, type BatchSource, type BatchZip } from '../batch';
import type { BuildResult, Plan, ReviewOverrides, RuleSet, WorksheetOptions } from '../engine';
import { DAMAGED_MESSAGE, NOT_PDF_MESSAGE, PASSWORD_MESSAGE } from '../engine/fileMessages';
import { optionsFrom } from '../ruleSets/starters';

// What one Worksheet build needs besides the Source PDF's bytes.
export interface BuildRequest {
  ruleSet: RuleSet;
  options: WorksheetOptions;
  edits: ReviewOverrides;
  // The Plan from an earlier build, so a rebuild skips detection.
  plan?: Plan;
}

// Builds one Worksheet. May take ownership of (transfer) the bytes it is given.
export type BuildWorksheet = (sourcePdf: Uint8Array, request: BuildRequest) => Promise<BuildResult>;

// A file for the student to save on their device.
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
  // Packs Worksheets into one ZIP; replaceable so tests can make it fail.
  zip?: (items: readonly BatchItem[], date: Date) => Promise<BatchZip>;
  now?: () => Date;
}

// Where a paper is in its batch: still queued, being built, or one of the four outcomes.
export type RowStatus = 'waiting' | 'working' | 'ready' | 'ready-with-warnings' | 'to-check' | 'cant-open';

// The outcomes a finished paper is counted under in the batch header.
export type CountedStatus = 'ready' | 'to-check' | 'cant-open';

// The words for each counted status, after a number ("3 to check") and as a heading.
export const STATUS_WORDS: Record<CountedStatus, { count: string; heading: string }> = {
  ready: { count: 'ready', heading: 'Ready' },
  'to-check': { count: 'to check', heading: 'To check' },
  'cant-open': { count: 'can’t open', heading: 'Can’t open' },
};

export interface Row {
  // Stays the same while the row is in the batch, whatever its position.
  id: number;
  name: string;
  source: BatchSource;
  item: BatchItem | null;
  edits: ReviewOverrides;
  rebuilding: boolean;
  status: RowStatus;
  // One short line about the paper: what was found, or what went wrong.
  note: string;
}

export interface Progress {
  done: number;
  total: number;
}

export type View = 'worksheet' | 'source';

export interface Selection {
  // Index into rows of the paper on the canvas.
  paper: number | null;
  question: string | null;
  view: View;
}

export interface DownloadPlan {
  // Worksheets the Download button saves, out of every paper in the batch.
  included: number;
  total: number;
  label: string;
  // Visible line saying which papers Download leaves out, or null when it leaves none out.
  skipLine: string | null;
  // One paper downloads as its PDF, more as a ZIP.
  format: 'pdf' | 'zip';
  // Why Download is off right now, or null when it can be used.
  disabledReason: string | null;
  // Set when making the ZIP failed; Download again retries it.
  failed: boolean;
}

// A re-run waiting for the student to confirm, because it would discard their edits.
export interface PendingRerun {
  ruleSet: RuleSet;
  // How many papers run again.
  papers: number;
}

export interface WorkspaceState {
  // The set-up card before any drop, the progress card while a batch works, then the workspace.
  screen: 'setup' | 'progress' | 'workspace';
  ruleSet: RuleSet;
  options: WorksheetOptions;
  rows: readonly Row[];
  // Null when no batch is working.
  progress: Progress | null;
  counts: Record<CountedStatus, number>;
  selection: Selection;
  download: DownloadPlan;
  // A plain message refusing the last files added, or null.
  refusal: string | null;
  // True when any paper has edits made in the editor.
  hasEdits: boolean;
  // How many worksheets are being rebuilt after a settings change or edits.
  rebuilding: number;
  rerun: PendingRerun | null;
}

type Listener = (state: WorkspaceState) => void;

// The rule set and settings a batch is built with.
interface Settings {
  ruleSet: RuleSet;
  options: WorksheetOptions;
}

interface BatchRun {
  abort: AbortController;
  done: number;
  total: number;
  // The settings of the paper now being built.
  building: Settings | null;
}

const NOTHING_SELECTED: Selection = { paper: null, question: null, view: 'worksheet' };

// Everything the tool does between files dropped and worksheets downloaded. It holds no DOM and no
// Svelte state: components render `state` and call its operations. It follows the store contract.
export class Workspace {
  #deps: WorkspaceDeps;
  #listeners = new Set<Listener>();
  #rows: Row[] = [];
  #nextId = 1;
  #ruleSet: RuleSet;
  #options: WorksheetOptions;
  // The rule set and settings the current batch is built with; replaced, never changed, on each change.
  #used: Settings | null = null;
  // The settings each row's worksheet was last built with, so a stale one can be rebuilt.
  #builtWith = new Map<number, Settings>();
  #rebuildLoop = false;
  #run: BatchRun | null = null;
  #opened = false;
  #selection: Selection = NOTHING_SELECTED;
  #refusal: string | null = null;
  #zipping = false;
  #zipFailed = false;
  #rerun: PendingRerun | null = null;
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

  // Chooses the rule set and settings the next batch is built with.
  setRuleSet(ruleSet: RuleSet): void {
    this.#ruleSet = ruleSet;
    this.#changed();
  }

  // Changes the working space settings; once papers are in, every worksheet rebuilds with them.
  setOptions(options: WorksheetOptions): void {
    if (sameOptions(options, this.#options)) return;
    this.#options = { ...options };
    if (this.#used) {
      this.#used = { ...this.#used, options: { ...options } };
      void this.#rebuildStale();
    }
    this.#changed();
  }

  // Switches to another rule set and its default settings, keeping the working space style.
  // A batch re-runs with it, after the student confirms when that would discard their edits.
  async pickRuleSet(ruleSet: RuleSet): Promise<void> {
    if (this.#rows.length && this.#state.hasEdits) {
      this.#rerun = { ruleSet, papers: this.#rows.length };
      return this.#changed();
    }
    await this.#rerunWith(ruleSet);
  }

  async confirmRerun(): Promise<void> {
    if (this.#rerun) await this.#rerunWith(this.#rerun.ruleSet);
  }

  cancelRerun(): void {
    this.#rerun = null;
    this.#changed();
  }

  // Adds papers to the batch and builds them, one at a time. Refuses files over the batch limits.
  async add(files: readonly BatchSource[]): Promise<void> {
    if (files.length === 0 || this.#run) return;
    this.#refusal = checkBatchSize([...this.#rows.map((r) => r.source), ...files]);
    if (this.#refusal) return this.#changed();

    if (this.#rows.length === 0) this.#used = { ruleSet: this.#ruleSet, options: { ...this.#options } };
    const first = this.#rows.length;
    const added = files.map((source) => this.#newRow(source));
    this.#rows = [...this.#rows, ...added];
    await this.#runRows(added, first);
  }

  // Builds the whole batch again from scratch with another rule set, dropping every edit.
  async #rerunWith(ruleSet: RuleSet): Promise<void> {
    this.#rerun = null;
    this.#ruleSet = ruleSet;
    this.#options = { ...optionsFrom(ruleSet), workingSpaceStyle: this.#options.workingSpaceStyle };
    if (this.#rows.length === 0) return this.#changed();
    this.#run?.abort.abort();
    const paper = this.#selection.paper ?? 0;
    this.#opened = false;
    this.#selection = NOTHING_SELECTED;
    this.#used = { ruleSet, options: { ...this.#options } };
    this.#builtWith.clear();
    // New ids, so a rebuild still in flight can't land on the re-run rows.
    this.#rows = this.#rows.map((r) => this.#newRow(r.source));
    await this.#runRows(this.#rows, paper);
  }

  // Detects and builds the given rows in order, then opens `first` unless a paper is already open.
  async #runRows(rows: readonly Row[], first: number): Promise<void> {
    const run: BatchRun = { abort: new AbortController(), done: 0, total: rows.length, building: null };
    this.#run = run;
    this.#zipFailed = false;
    this.#changed();

    const build = (bytes: Uint8Array) => {
      run.building = this.#used!;
      return this.#deps.build(bytes, { ...run.building, edits: {} });
    };
    await runBatch(rows.map((r) => r.source), build, {
      signal: run.abort.signal,
      onProgress: ({ current }) => this.#updateRow(rows[current - 1].id, { status: 'working', note: 'Working…' }),
      onItem: (item, index) => {
        run.done++;
        this.#builtWith.set(rows[index].id, run.building!);
        this.#updateRow(rows[index].id, finished(item));
      },
    });
    if (this.#run !== run) return;
    this.#run = null;
    if (!this.#opened) this.#open(first);
    this.#changed();
    void this.#rebuildStale();
  }

  // Stops the batch that is working and goes back to the set-up card.
  cancel(): void {
    if (!this.#run) return;
    this.#run.abort.abort();
    this.#run = null;
    this.#rows = [];
    this.#used = null;
    this.#builtWith.clear();
    this.#opened = false;
    this.#selection = NOTHING_SELECTED;
    this.#changed();
  }

  // Shows a paper on the canvas; works for a finished paper while the rest of the batch still works.
  open(paper: number): void {
    const row = this.#rows[paper];
    if (!row || row.status === 'waiting' || row.status === 'working') return;
    this.#open(paper);
    this.#changed();
  }

  selectQuestion(question: string | null): void {
    this.#selection = { ...this.#selection, question };
    this.#changed();
  }

  showView(view: View): void {
    this.#selection = { ...this.#selection, view };
    this.#changed();
  }

  // Rebuilds one paper's Worksheet with the student's edits, from its Plan, without detecting again.
  async applyEdits(paper: number, edits: ReviewOverrides): Promise<void> {
    const row = this.#rows[paper];
    if (!row || !this.#used || row.rebuilding) return;
    const used = this.#used;
    const plan = row.item?.plan ?? undefined;
    this.#updateRow(row.id, { edits, rebuilding: true });
    const item = await buildItem(row.source, (bytes) => this.#deps.build(bytes, { ...used, edits, plan }));
    if (!this.#rows.some((r) => r.id === row.id)) return;
    this.#builtWith.set(row.id, used);
    this.#updateRow(row.id, { ...finished(item), rebuilding: false });
  }

  // Rebuilds, one at a time and from their plans, the worksheets built with older settings.
  // A change made meanwhile leaves the row stale again, so the loop picks it up once more.
  async #rebuildStale(): Promise<void> {
    const stale = (r: Row) => included(r) && this.#builtWith.get(r.id) !== this.#used;
    if (this.#rows.some(stale)) {
      this.#rows = this.#rows.map((r) => (stale(r) ? { ...r, rebuilding: true } : r));
      this.#changed();
    }
    if (this.#rebuildLoop) return;
    this.#rebuildLoop = true;
    for (let row = this.#rows.find(stale); row; row = this.#rows.find(stale)) {
      const used = this.#used!;
      const { edits, item } = row;
      const rebuilt = await buildItem(row.source, (bytes) => this.#deps.build(bytes, { ...used, edits, plan: item!.plan ?? undefined }));
      if (!this.#rows.some((r) => r.id === row!.id)) continue;
      this.#builtWith.set(row.id, used);
      this.#updateRow(row.id, { ...finished(rebuilt), rebuilding: used !== this.#used });
    }
    this.#rebuildLoop = false;
  }

  // Saves every included Worksheet: one paper as its PDF, more as a ZIP.
  async download(): Promise<void> {
    if (this.#state.download.disabledReason) return;
    const items = this.#rows.filter(included).map((r) => r.item!);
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

  // Saves one paper's Worksheet on its own.
  downloadOne(paper: number): void {
    const row = this.#rows[paper];
    if (row && included(row) && !row.rebuilding) this.#savePdf(row.item!);
  }

  dismissDownloadError(): void {
    this.#zipFailed = false;
    this.#changed();
  }

  #savePdf(item: BatchItem): void {
    this.#deps.save({ name: item.name, type: 'application/pdf', bytes: item.worksheetPdf! });
  }

  #newRow(source: BatchSource): Row {
    return { id: this.#nextId++, name: source.name, source, item: null, edits: {}, rebuilding: false, status: 'waiting', note: 'Waiting' };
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
    const counts = { ready: 0, 'to-check': 0, 'cant-open': 0 };
    for (const row of rows) {
      const counted = countedStatus(row.status);
      if (counted) counts[counted]++;
    }
    const run = this.#run;
    return {
      screen: rows.length === 0 ? 'setup' : run && !this.#opened ? 'progress' : 'workspace',
      ruleSet: this.#ruleSet,
      options: this.#options,
      rows,
      progress: run ? { done: run.done, total: run.total } : null,
      counts,
      selection: this.#selection,
      download: this.#downloadPlan(counts),
      refusal: this.#refusal,
      hasEdits: rows.some((r) => hasEdits(r.edits)),
      rebuilding: rows.filter((r) => r.rebuilding).length,
      rerun: this.#rerun,
    };
  }

  #downloadPlan(counts: Record<CountedStatus, number>): DownloadPlan {
    const total = this.#rows.length;
    const includedCount = this.#rows.filter(included).length;
    return {
      included: includedCount,
      total,
      label: this.#run ? 'Download' : downloadLabel(includedCount, total),
      skipLine: this.#run ? null : skipLine(counts),
      format: includedCount === 1 ? 'pdf' : 'zip',
      disabledReason: this.#disabledReason(includedCount),
      failed: this.#zipFailed,
    };
  }

  #disabledReason(includedCount: number): string | null {
    if (this.#run) return `Download turns on when all ${this.#rows.length} papers are done.`;
    if (this.#rows.some((r) => r.rebuilding)) return 'Download waits until the worksheets are rebuilt.';
    if (this.#zipping) return 'Making the ZIP file…';
    if (includedCount === 0) return 'No worksheets to download yet.';
    return null;
  }
}

function sameOptions(a: WorksheetOptions, b: WorksheetOptions): boolean {
  return a.workingSpace === b.workingSpace && a.workingSpaceStyle === b.workingSpaceStyle && a.keepFrontMatter === b.keepFrontMatter;
}

function finished(item: BatchItem): Partial<Row> {
  const status = statusOf(item);
  return { item, status, note: noteFor(item, status) };
}

function statusOf(item: BatchItem): RowStatus {
  const plan = item.plan;
  if (item.error || !plan || plan.status === 'invalid') return 'cant-open';
  if (plan.status === 'unreadable' || plan.status === 'no-questions') return 'to-check';
  if (!item.worksheetPdf) return 'cant-open';
  return plan.warnings.length ? 'ready-with-warnings' : 'ready';
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function noteFor(item: BatchItem, status: RowStatus): string {
  const plan = item.plan;
  if (status === 'to-check') return plan!.status === 'unreadable' ? 'Scanned, so no text to read' : 'No questions found';
  if (status === 'cant-open') {
    if (plan?.message === PASSWORD_MESSAGE) return 'Password-protected';
    if (plan?.message === DAMAGED_MESSAGE) return 'File is damaged';
    if (plan?.message === NOT_PDF_MESSAGE) return 'Not a PDF';
    return 'Margin can’t open this file';
  }
  const parts = [plural(plan!.questions.filter((q) => !q.discarded).length, 'question', 'questions')];
  if (plan!.warnings.length) parts.push(plural(plan!.warnings.length, 'warning', 'warnings'));
  return parts.join(' · ');
}

function countedStatus(status: RowStatus): CountedStatus | null {
  if (status === 'ready' || status === 'ready-with-warnings') return 'ready';
  if (status === 'to-check' || status === 'cant-open') return status;
  return null;
}

function included(row: Row): boolean {
  return countedStatus(row.status) === 'ready' && !!row.item?.worksheetPdf;
}

function hasEdits(edits: ReviewOverrides): boolean {
  return Object.values(edits).some((list) => list && list.length > 0);
}

// "Download 28 of 34" when some papers are skipped, else how many worksheets it saves.
function downloadLabel(included: number, total: number): string {
  if (included < total) return `Download ${included} of ${total}`;
  return included === 1 ? 'Download worksheet' : `Download ${included} worksheets`;
}

// "Download skips 1 paper until its questions are marked, and 2 files Margin can’t open."
function skipLine(counts: Record<CountedStatus, number>): string | null {
  const check = counts['to-check'];
  const broken = counts['cant-open'];
  const parts = [
    check ? `${plural(check, 'paper', 'papers')} until ${check === 1 ? 'its' : 'their'} questions are marked` : '',
    broken ? `${plural(broken, 'file', 'files')} Margin can’t open` : '',
  ].filter(Boolean);
  return parts.length ? `Download skips ${parts.join(', and ')}.` : null;
}
