import type { BatchSource } from '../../batch';
import type { Plan, RuleSet } from '../../engine';
import { canonicalJson } from '../../ruleSets/codec';
import type { RuleSetError, RuleSetField } from '../../ruleSets/validate';
import { messageOf, previewRequest, type BuildWorksheet, type PreviewPaper } from '../../workspace';
import { addedFixes, fixResultLine, undoableFix, withFix, withoutLatest, type BatchCount, type FixUpdate, type LabelFixStep, type QuestionLabel } from './fixHistory';
import { batchFinding, type AddedFix, type NearMissGroup } from './preview';
import type { PreviewWaiting } from './worksheetPreview';

export interface PreviewInput {
  ruleSet: RuleSet;
  errors: readonly RuleSetError[];
  paper: PreviewPaper | null;
  batch: readonly PreviewPaper[];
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
  fixes: AddedFix[];
  fixResult: string | null;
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

export const WAIT_AFTER_CHANGE_MS = 250;
const FINDS_NONE_WITHOUT: RuleSetField = 'questionLabel.words';
const RUNS_WITHOUT: readonly RuleSetField[] = ['name', FINDS_NONE_WITHOUT];

export class PreviewRun {
  #build: BuildWorksheet;
  #listeners = new Set<Listener>();
  #draft: Draft | null = null;
  #paper: PaperRead | null = null;
  #built: BuiltPreview | null = null;
  #buildError = '';
  #fixes: LabelFixStep[] = [];
  #batch: readonly PreviewPaper[] = [];
  #batchCount: BatchCount | null = null;
  #buildTimer?: ReturnType<typeof setTimeout>;
  #countTimer?: ReturnType<typeof setTimeout>;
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

  update({ ruleSet, errors, paper, batch }: PreviewInput): void {
    const source = paper?.source ?? null;
    const draft = draftFrom(ruleSet, errors);
    const sameDraft = isSameDraft(this.#draft, draft);
    const samePaper = (this.#paper?.source ?? null) === source;
    const samePreview = sameDraft && samePaper;
    const sameBatch = hasSamePapers(this.#batch, batch);
    if (samePreview && sameBatch) return;
    if (!sameDraft) this.#draft = draft;
    if (!samePaper) this.#show(source);
    if (!sameBatch) {
      this.#batch = batch;
      this.#batchCount = null;
    }
    if (!samePreview) this.#scheduleBuild();
    this.#scheduleCount();
    this.#changed();
  }

  addFix(group: NearMissGroup): QuestionLabel | null {
    if (!this.#draft || !this.#paper) return null;
    return this.#applyFix(withFix(this.#fixes, this.#draft.ruleSet, group, this.#paper.source));
  }

  undoFix(): QuestionLabel | null {
    const undoable = this.#undoable();
    return undoable && this.#applyFix(withoutLatest(this.#fixes, undoable));
  }

  close(): void {
    clearTimeout(this.#buildTimer);
    clearTimeout(this.#countTimer);
    this.#paper = null;
  }

  #applyFix({ steps, questionLabel }: FixUpdate): QuestionLabel {
    this.#fixes = steps;
    this.#changed();
    return questionLabel;
  }

  #undoable(): LabelFixStep | null {
    return this.#draft && undoableFix(this.#fixes, this.#paper?.source, this.#draft.ruleSet.questionLabel);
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
    clearTimeout(this.#buildTimer);
    const draft = this.#draft;
    const paper = this.#paper;
    if (!draft || draft.broken || !paper?.bytes) return;
    const bytes = paper.bytes;
    this.#buildTimer = setTimeout(() => void this.#buildFor(draft, paper, bytes), WAIT_AFTER_CHANGE_MS);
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

  #scheduleCount(): void {
    clearTimeout(this.#countTimer);
    const draft = this.#draft;
    const paper = this.#paper;
    if (!draft || draft.broken || !paper || !this.#batch.length || !this.#undoable()) return;
    this.#countTimer = setTimeout(() => void this.#countFor(draft, paper, this.#batch), WAIT_AFTER_CHANGE_MS);
  }

  async #countFor(draft: Draft, paper: PaperRead, batch: readonly PreviewPaper[]): Promise<void> {
    const finding = await batchFinding(batch, draft.ruleSet, this.#build);
    if (!this.#isCurrent(draft, paper) || batch !== this.#batch) return;
    this.#batchCount = { key: canonicalJson(draft.ruleSet), finding };
    this.#changed();
  }

  #isCurrent = (draft: Draft, paper: PaperRead): boolean => draft === this.#draft && paper === this.#paper;

  #changed(): void {
    this.#state = this.#derive();
    for (const listener of this.#listeners) listener(this.#state);
  }

  #derive(): PreviewRunState {
    const undoable = this.#undoable();
    return {
      sourcePdf: this.#paper?.bytes ?? null,
      readFailed: this.#paper?.failed ?? false,
      built: this.#built,
      waiting: this.#waiting(),
      buildError: this.#buildError,
      fixes: addedFixes(this.#fixes, this.#paper?.source, undoable),
      fixResult: this.#fixResult(undoable),
    };
  }

  #fixResult(undoable: LabelFixStep | null): string | null {
    if (!this.#draft || !this.#built) return null;
    const { plan, ruleSet: builtWith } = this.#built;
    return fixResultLine({ undoable, plan, builtWith, ruleSet: this.#draft.ruleSet, batchCount: this.#batchCount });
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

const isSameDraft = (a: Draft | null, b: Draft): boolean => a !== null && a.ruleSet === b.ruleSet && a.broken === b.broken && a.findsNone === b.findsNone;

const hasSamePapers = (a: readonly PreviewPaper[], b: readonly PreviewPaper[]): boolean => a.length === b.length && a.every((paper, i) => paper.source === b[i].source);
