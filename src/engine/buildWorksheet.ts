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
import { acceptInSequence, findLabelCandidates, findNearMisses, type LabelCandidate } from './questionLabels';
import { lineStart, questionStart, regionsBetween, type PageFrame, type PagePosition } from './questionRanges';
import { renderWorksheet, type Block } from './renderWorksheet';
import { findSubParts } from './subParts';
import { groupTextLines, type TextLine } from './textLines';
import type { PDFDocument } from '@cantoo/pdf-lib';
import type { PdfTextPage } from '../pdf/readPdfText';
import type { Band, BuildRequest, BuildResult, EditorEdits, EndMarkerMatch, Plan, PlanLayout, PlannedQuestion, RejectedCandidate, RejectedReason, RuleSet, WorksheetOptions } from './types';

export async function buildWorksheet(sourcePdf: Uint8Array, request: BuildRequest): Promise<BuildResult> {
  const { ruleSet, options, edits, previousPlan } = request;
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
  const ignoreZones = ignoreZonesAround(candidates, pages, marks, ruleSet);
  const frames = contentFrames(pages, marks, ignoreZones);
  const inFrame = (line: TextLine) => isInFrames(line, frames);
  const contentLines = lines.filter(inFrame);

  const sequence = acceptLabels(candidates.filter((candidate) => inFrame(candidate.line)), contentLines, ruleSet);
  const inIgnoreZones = candidates.filter((candidate) => !inFrame(candidate.line)).map((candidate) => ({ candidate, reason: 'in-ignore-zone' as const }));
  const rejected = inReadingOrder([...inIgnoreZones, ...sequence.rejected], lines);
  const detected = detectQuestions(sequence.accepted, { contentLines, frames, end: questionsEnd(sequence.endLine, frames) }, ruleSet);

  return {
    status: detected.length ? 'ok' : 'no-questions',
    message: detected.length ? undefined : NO_QUESTIONS_MESSAGE,
    pageCount: pages.length,
    ignoreZones,
    frontMatter: null,
    endMarker: sequence.endLine ? endMarkerAt(sequence.endLine) : null,
    questions: [],
    detected,
    rejectedCandidates: rejected.map(rejectedCandidate),
    nearMisses: findNearMisses(contentLines, candidates, detected.map((question) => question.number), ruleSet),
    warnings: layoutWarnings(pages),
    layout: layoutOf(pages, marks, frames),
  };
}

function ignoreZonesAround(candidates: LabelCandidate[], pages: PdfTextPage[], marks: Mark[][], ruleSet: RuleSet) {
  const labelLines = new Set(candidates.filter((candidate) => candidate.atLineStart).map((candidate) => candidate.line));
  const heights = pages.map((page) => page.height);
  return findIgnoreZones(ruleSet.ignoreZones, marks, heights, (mark) => !!mark.line && labelLines.has(mark.line));
}

function contentFrames(pages: PdfTextPage[], marks: Mark[][], ignoreZones: Plan['ignoreZones']): PageFrame[] {
  return pages.map((page, index) => {
    const band = contentBand(ignoreZones, page.pageNumber, page.height);
    return { page: page.pageNumber, ...band, marks: marks[index].filter((mark) => insideBand(mark, band)) };
  });
}

const isInFrames = (line: TextLine, frames: PageFrame[]) => frames[line.page - 1].marks.some((mark) => 'line' in mark && mark.line === line);

const inReadingOrder = (rejected: RejectedLabel[], lines: TextLine[]) => [...rejected].sort((a, b) => lines.indexOf(a.candidate.line) - lines.indexOf(b.candidate.line));

function questionsEnd(endLine: TextLine | null, frames: PageFrame[]): PagePosition {
  if (endLine) return lineStart(endLine);
  const lastFrame = frames[frames.length - 1];
  return { page: lastFrame.page, top: lastFrame.bottom };
}

const endMarkerAt = ({ text, page, top }: TextLine): EndMarkerMatch => ({ text, page, top });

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
  const starts = accepted.map((label, index) => questionStart(label.line, contentLines, accepted[index - 1]?.line ?? null));
  const regions = regionsBetween(starts, end, frames);
  return accepted.map((label, index): PlannedQuestion => {
    const stop = starts[index + 1] ?? end;
    const lines = contentLines.filter((line) => !isBefore(line, starts[index]) && isBefore(line, stop));
    const { kind, markers } = findSubParts(label, lines, ruleSet.subPartStyles);
    const split = QUESTION_KINDS[kind].splitPolicy(ruleSet);
    const pieces = regionsBetween([starts[index], ...markers.slice(1).map((marker) => lineStart(marker.line))], stop, frames);
    return {
      id: `d${index + 1}`,
      number: label.number,
      labelText: label.labelText,
      regions: regions[index],
      kind,
      subParts: markers.map((marker, markerIndex) => ({ label: marker.label, page: marker.line.page, top: marker.line.top, regions: pieces[markerIndex], split: markerIndex > 0 && split })),
      discarded: false,
    };
  });
}

const rejectedCandidate = ({ candidate, reason }: RejectedLabel): RejectedCandidate => ({
  number: candidate.number,
  labelText: candidate.labelText,
  lineText: candidate.line.text,
  page: candidate.line.page,
  top: candidate.line.top,
  reason,
});

function layoutOf(pages: { width: number; height: number }[], marks: Mark[][], bands: Band[]): PlanLayout {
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
    nearMisses: [],
    warnings: [],
  };
}
