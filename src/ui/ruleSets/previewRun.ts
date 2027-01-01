import type { BatchSource } from '../../batch';
import type { Plan, RuleSet } from '../../engine';
import type { RuleSetError, RuleSetField } from '../../ruleSets/validate';
import { messageOf, previewRequest, type BuildWorksheet, type PreviewPaper } from '../../workspace';
import type { PreviewWaiting } from './worksheetPreview';

export interface PreviewInput {
  ruleSet: RuleSet;
  errors: readonly RuleSetError[];
  paper: PreviewPaper | null;
}

export interface BuiltPreview {
  plan: Plan;
  ruleSet: RuleSet;
}

export interface PreviewRunState {
  sourcePdf: Uint8Array | null;
  readFailed: boolean;
  built: BuiltPreview | null;
  waiting: PreviewWaiting | null;
  buildError: string;
}

interface PaperRead {
  source: BatchSource;
  bytes: Uint8Array | null;
  failed: boolean;
}

interface Draft {
  ruleSet: RuleSet;
  broken: boolean;
  findsNone: boolean;
}

type Listener = (state: PreviewRunState) => void;

const WAIT_MS = 250;
const FINDS_NONE_WITHOUT: RuleSetField = 'questionLabel.words';
const RUNS_WITHOUT: readonly RuleSetField[] = ['name', FINDS_NONE_WITHOUT];

export class PreviewRun {
  #build: BuildWorksheet;
  #listeners = new Set<Listener>();
  #draft: Draft | null = null;
  #paper: PaperRead | null = null;
  #built: BuiltPreview | null = null;
  #buildError = '';
  #timer?: ReturnType<typeof setTimeout>;
  #state: PreviewRunState;

  constructor(build: BuildWorksheet) {
    this.#build = build;
    this.#state = this.#derive();
  }

  get state(): PreviewRunState {
    return this.#state;
  }

  subscribe(listener: Listener): () => void {
    this.#listeners.add(listener);
    listener(this.#state);
    return () => this.#listeners.delete(listener);
  }

  update({ ruleSet, errors, paper }: PreviewInput): void {
    const source = paper?.source ?? null;
    const draft = draftFrom(ruleSet, errors);
    const sameDraft = this.#draft !== null && isSameDraft(this.#draft, draft);
    const samePaper = (this.#paper?.source ?? null) === source;
    if (sameDraft && samePaper) return;
    if (!sameDraft) this.#draft = draft;
    if (!samePaper) this.#show(source);
    this.#scheduleBuild();
    this.#changed();
  }

  close(): void {
    clearTimeout(this.#timer);
    this.#paper = null;
  }

  #show(source: BatchSource | null): void {
    this.#built = null;
    this.#buildError = '';
    this.#paper = source && { source, bytes: null, failed: false };
    if (this.#paper) void this.#read(this.#paper);
  }

  async #read(paper: PaperRead): Promise<void> {
    try {
      paper.bytes = new Uint8Array(await paper.source.arrayBuffer());
    } catch {
      paper.failed = true;
    }
    if (paper !== this.#paper) return;
    this.#scheduleBuild();
    this.#changed();
  }

  #scheduleBuild(): void {
    clearTimeout(this.#timer);
    const draft = this.#draft;
    const paper = this.#paper;
    if (!draft || draft.broken || !paper?.bytes) return;
    const bytes = paper.bytes;
    this.#timer = setTimeout(() => void this.#buildFor(draft, paper, bytes), WAIT_MS);
  }

  async #buildFor(draft: Draft, paper: PaperRead, bytes: Uint8Array): Promise<void> {
    try {
      const { plan } = await this.#build(bytes.slice(), previewRequest(draft.ruleSet));
      if (!this.#isCurrent(draft, paper)) return;
      this.#built = { plan: draft.findsNone ? { ...plan, questions: [] } : plan, ruleSet: draft.ruleSet };
      this.#buildError = '';
    } catch (e) {
      if (!this.#isCurrent(draft, paper)) return;
      this.#buildError = messageOf(e);
    }
    this.#changed();
  }

  #isCurrent = (draft: Draft, paper: PaperRead): boolean => draft === this.#draft && paper === this.#paper;

  #changed(): void {
    this.#state = this.#derive();
    for (const listener of this.#listeners) listener(this.#state);
  }

  #derive(): PreviewRunState {
    return {
      sourcePdf: this.#paper?.bytes ?? null,
      readFailed: this.#paper?.failed ?? false,
      built: this.#built,
      waiting: this.#waiting(),
      buildError: this.#buildError,
    };
  }

  #waiting(): PreviewWaiting | null {
    if (!this.#paper) return null;
    if (this.#draft?.broken) return 'broken';
    return this.#built ? null : 'reading';
  }
}

const draftFrom = (ruleSet: RuleSet, errors: readonly RuleSetError[]): Draft => ({
  ruleSet,
  broken: errors.some((e) => !RUNS_WITHOUT.includes(e.field)),
  findsNone: errors.some((e) => e.field === FINDS_NONE_WITHOUT),
});

const isSameDraft = (a: Draft, b: Draft): boolean => a.ruleSet === b.ruleSet && a.broken === b.broken && a.findsNone === b.findsNone;
