import { readPdfGraphics } from '../pdf/readPdfGraphics';
import { findEndMarker } from './endMarker';
import { contentBand, findIgnoreZones } from './ignoreZones';
import { openForCopying, openSource, type NotOpened } from './openSource';
import { applyEditorEdits } from './editorEdits';
import { frontMatterFor, insideBand } from './boundaries';
import { workingSpacePieces } from './workingSpacePieces';
import { pageMarks, type Mark } from './pageContent';
import { isUnreadable, layoutWarnings, NO_QUESTIONS_MESSAGE, UNREADABLE_MESSAGE } from './sourceChecks';
import { QUESTION_KINDS } from './questionKinds';
import { acceptInSequence, findLabelCandidates, type LabelCandidate } from './questionLabels';
import { lineStart, questionStart, regionsBetween, type PageFrame, type PagePosition } from './questionRanges';
import { renderWorksheet, type Block } from './renderWorksheet';
import { findSubParts } from './subParts';
import { groupTextLines, type TextLine } from './textLines';
import type { PDFDocument } from '@cantoo/pdf-lib';
import type { PdfTextPage } from '../pdf/readPdfText';
import type { BuildRequest, BuildResult, EditorEdits, Plan, PlanLayout, PlannedQuestion, RejectedCandidate, RejectedReason, RuleSet, WorksheetOptions } from './types';

export async function buildWorksheet(sourcePdf: Uint8Array, request: BuildRequest): Promise<BuildResult> {
  const { ruleSet, options, edits, plan: previousPlan } = request;
  if (previousPlan?.layout && previousPlan.status !== 'invalid') {
    const opened = await openForCopying(sourcePdf);
    if (!opened.ok) return notOpenedResult(opened);
    return withEdits(opened.doc, previousPlan, edits, options);
  }

  const opened = await openSource(sourcePdf);
  if (!opened.ok) return notOpenedResult(opened);
  const { doc: source, pages } = opened;
  const lines = groupTextLines(pages);
  const marks = pageMarks(pages.length, lines, await readPdfGraphics(sourcePdf));
  const plan = isUnreadable(pages) ? unreadablePlan(pages, marks) : detectPlan(pages, lines, marks, ruleSet);
  return withEdits(source, plan, edits, options);
}

const notOpenedResult = (opened: NotOpened): BuildResult => ({
  plan: { ...emptyPlan('invalid', 0, opened.message), invalidReason: opened.reason },
  worksheetPdf: null,
});

function unreadablePlan(pages: PdfTextPage[], marks: Mark[][]): Plan {
  const bands = pages.map(({ height }) => ({ top: 0, bottom: height }));
  return { ...emptyPlan('unreadable', pages.length, UNREADABLE_MESSAGE), layout: layoutOf(pages, marks, bands) };
}

function detectPlan(pages: PdfTextPage[], lines: TextLine[], marks: Mark[][], ruleSet: RuleSet): Plan {
  const candidates = findLabelCandidates(lines, ruleSet);
  const labelLines = new Set(candidates.filter((c) => c.atLineStart).map((c) => c.line));
  const heights = pages.map((p) => p.height);
  const ignoreZones = findIgnoreZones(ruleSet.ignoreZones, marks, heights, (m) => !!m.line && labelLines.has(m.line));
  const frames: PageFrame[] = pages.map((p, i) => {
    const band = contentBand(ignoreZones, p.pageNumber, p.height);
    return { page: p.pageNumber, ...band, marks: marks[i].filter((m) => insideBand(m, band)) };
  });
  const inFrame = (line: TextLine) => frames[line.page - 1].marks.some((m) => 'line' in m && m.line === line);
  const contentLines = lines.filter(inFrame);

  const sequence = acceptLabels(candidates.filter((c) => inFrame(c.line)), contentLines, ruleSet);
  const rejected: RejectedLabel[] = [
    ...candidates.filter((c) => !inFrame(c.line)).map((candidate) => ({ candidate, reason: 'in-ignore-zone' as const })),
    ...sequence.rejected,
  ].sort((a, b) => lines.indexOf(a.candidate.line) - lines.indexOf(b.candidate.line));
  const lastFrame = frames[frames.length - 1];
  const end: PagePosition = sequence.endLine ? lineStart(sequence.endLine) : { page: lastFrame.page, top: lastFrame.bottom };
  const detected = detectQuestions(sequence.accepted, { contentLines, frames, end }, ruleSet);

  return {
    status: detected.length ? 'ok' : 'no-questions',
    message: detected.length ? undefined : NO_QUESTIONS_MESSAGE,
    pageCount: pages.length,
    ignoreZones,
    frontMatter: null,
    endMarker: sequence.endLine ? { text: sequence.endLine.text, page: sequence.endLine.page, top: sequence.endLine.top } : null,
    questions: [],
    detected,
    rejectedCandidates: rejected.map(rejectedCandidate),
    warnings: layoutWarnings(pages),
    layout: layoutOf(pages, marks, frames),
  };
}

type RejectedLabel = { candidate: LabelCandidate; reason: RejectedReason };

function acceptLabels(usable: LabelCandidate[], contentLines: TextLine[], ruleSet: RuleSet) {
  const first = acceptInSequence(usable, ruleSet).accepted[0];
  const endLine = first ? findEndMarker(contentLines, lineStart(first.line), ruleSet.endMarker) : null;
  const beforeEnd = endLine ? usable.filter((c) => isBefore(c.line, lineStart(endLine))) : usable;
  return { ...acceptInSequence(beforeEnd, ruleSet), endLine };
}

interface QuestionArea {
  contentLines: TextLine[];
  frames: PageFrame[];
  end: PagePosition;
}

function detectQuestions(accepted: LabelCandidate[], { contentLines, frames, end }: QuestionArea, ruleSet: RuleSet): PlannedQuestion[] {
  const starts = accepted.map((c, i) => questionStart(c.line, contentLines, accepted[i - 1]?.line ?? null));
  const regions = regionsBetween(starts, end, frames);
  return accepted.map((c, i): PlannedQuestion => {
    const stop = starts[i + 1] ?? end;
    const lines = contentLines.filter((l) => !isBefore(l, starts[i]) && isBefore(l, stop));
    const { kind, markers } = findSubParts(c, lines, ruleSet.subPartStyles);
    const split = QUESTION_KINDS[kind].splitPolicy(ruleSet);
    const pieces = regionsBetween([starts[i], ...markers.slice(1).map((m) => lineStart(m.line))], stop, frames);
    return {
      id: `d${i + 1}`,
      number: c.number,
      labelText: c.labelText,
      regions: regions[i],
      kind,
      subParts: markers.map((m, k) => ({ label: m.label, page: m.line.page, top: m.line.top, regions: pieces[k], split: k > 0 && split })),
      discarded: false,
    };
  });
}

const rejectedCandidate = ({ candidate: c, reason }: RejectedLabel): RejectedCandidate => ({
  number: c.number,
  labelText: c.labelText,
  lineText: c.line.text,
  page: c.line.page,
  top: c.line.top,
  reason,
});

function layoutOf(pages: { width: number; height: number }[], marks: Mark[][], bands: { top: number; bottom: number }[]): PlanLayout {
  return {
    pageSize: [pages[0].width, pages[0].height],
    printed: marks.map((page) => page.map((m) => ({ top: m.top, bottom: m.bottom }))),
    bands: bands.map(({ top, bottom }) => ({ top, bottom })),
  };
}

async function withEdits(source: PDFDocument, found: Plan, edits: EditorEdits, options: WorksheetOptions): Promise<BuildResult> {
  const layout = found.layout!;
  const questions = applyEditorEdits(found.detected, edits, layout);
  const plan = { ...found, questions, frontMatter: frontMatterFor(questions, layout) };
  return { plan, worksheetPdf: questions.length ? await layOut(source, plan, options) : null };
}

function layOut(source: PDFDocument, plan: Plan, options: WorksheetOptions): Promise<Uint8Array> {
  const keptFrontMatter = options.keepFrontMatter ? plan.frontMatter : null;
  const frontBlock: Block = { regions: keptFrontMatter?.regions ?? [], workingSpace: false };
  const blocks: Block[] = options.keepFrontMatter ? [frontBlock] : [];
  let previous = frontBlock;
  for (const q of plan.questions) {
    if (q.discarded) {
      previous.regions = [...previous.regions, ...q.regions];
      continue;
    }
    const own = workingSpacePieces(q).map((regions) => ({ regions, workingSpace: true }));
    blocks.push(...own);
    previous = own[own.length - 1];
  }
  const { pageSize, printed } = plan.layout!;
  return renderWorksheet(
    source,
    { frontMatterPages: keptFrontMatter?.pages ?? [], blocks },
    { workingSpace: options.workingSpace, workingSpaceStyle: options.workingSpaceStyle, pageSize, marks: printed },
  );
}

const isBefore = (line: TextLine, position: PagePosition) =>
  line.page < position.page || (line.page === position.page && line.top < position.top);

function emptyPlan(status: Plan['status'], pageCount: number, message?: string): Plan {
  return {
    status,
    message,
    pageCount,
    ignoreZones: { mode: 'auto', zones: [] },
    frontMatter: null,
    endMarker: null,
    questions: [],
    detected: [],
    rejectedCandidates: [],
    warnings: [],
  };
}
