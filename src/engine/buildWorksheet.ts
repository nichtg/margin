import { readPdfGraphics } from '../pdf/readPdfGraphics';
import { findEndMarker } from './endMarker';
import { contentBand, findIgnoreZones } from './ignoreZones';
import { openForCopying, openSource } from './openSource';
import { applyEditorEdits } from './editorEdits';
import { frontMatterFor } from './boundaries';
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
import type { BuildResult, EditorEdits, Plan, PlanLayout, PlannedQuestion, RejectedReason, RuleSet, WorksheetOptions } from './types';

// Turns a Source PDF into a Plan and Worksheet, reusing `previousPlan` instead of detecting again.
export async function buildWorksheet(
  sourcePdf: Uint8Array,
  ruleSet: RuleSet,
  options: WorksheetOptions,
  edits: EditorEdits,
  previousPlan?: Plan,
): Promise<BuildResult> {
  // A paper Margin found no Questions in has a layout too, so Questions marked by hand go straight to layout.
  if (previousPlan?.layout && previousPlan.status !== 'invalid') {
    const opened = await openForCopying(sourcePdf);
    if (!opened.ok) return { plan: { ...emptyPlan('invalid', 0, opened.message), invalidReason: opened.reason }, worksheetPdf: null };
    return withEdits(opened.doc, previousPlan, edits, options);
  }

  const opened = await openSource(sourcePdf);
  if (!opened.ok) return { plan: { ...emptyPlan('invalid', 0, opened.message), invalidReason: opened.reason }, worksheetPdf: null };
  const { doc: source, pages } = opened;
  const lines = groupTextLines(pages);
  const marks = pageMarks(pages.length, lines, await readPdfGraphics(sourcePdf));
  const heights = pages.map((p) => p.height);

  // A scan has no text to detect Questions in; its whole pages are there to mark them on by hand.
  if (isUnreadable(pages)) {
    const bands = heights.map((height) => ({ top: 0, bottom: height }));
    const plan = { ...emptyPlan('unreadable', pages.length, UNREADABLE_MESSAGE), layout: layoutOf(pages, marks, bands) };
    return withEdits(source, plan, edits, options);
  }

  // Ignore Zones: Question Labels never count as a repeated header or footer.
  const candidates = findLabelCandidates(lines, ruleSet);
  const labelLines = new Set(candidates.filter((c) => c.atLineStart).map((c) => c.line));
  const ignoreZones = findIgnoreZones(ruleSet.ignoreZones, marks, heights, (m) => !!m.line && labelLines.has(m.line));
  // Keeps the marks whose vertical midpoint falls inside the page's content band.
  const frames: PageFrame[] = pages.map((p, i) => {
    const band = contentBand(ignoreZones, p.pageNumber, p.height);
    const inside = marks[i].filter((m) => (m.top + m.bottom) / 2 >= band.top && (m.top + m.bottom) / 2 <= band.bottom);
    return { page: p.pageNumber, ...band, marks: inside };
  });
  const inFrame = (line: TextLine) => frames[line.page - 1].marks.some((m) => 'line' in m && m.line === line);
  const contentLines = lines.filter(inFrame);

  const rejected: { candidate: LabelCandidate; reason: RejectedReason }[] = candidates
    .filter((c) => !inFrame(c.line))
    .map((candidate) => ({ candidate, reason: 'in-ignore-zone' }));
  const usable = candidates.filter((c) => inFrame(c.line));

  // The End Marker is looked for after the first Question; labels after it are dropped.
  const first = acceptInSequence(usable, ruleSet).accepted[0];
  const endLine = first ? findEndMarker(contentLines, lineStart(first.line), ruleSet.endMarker) : null;
  const beforeEnd = endLine ? usable.filter((c) => isBefore(c.line, lineStart(endLine))) : usable;
  const decision = acceptInSequence(beforeEnd, ruleSet);
  rejected.push(...decision.rejected);
  rejected.sort((a, b) => lines.indexOf(a.candidate.line) - lines.indexOf(b.candidate.line));
  const accepted = decision.accepted;

  const starts = accepted.map((c, i) => questionStart(c.line, contentLines, accepted[i - 1]?.line ?? null));
  const lastFrame = frames[frames.length - 1];
  const end: PagePosition = endLine ? lineStart(endLine) : { page: lastFrame.page, top: lastFrame.bottom };
  const regions = regionsBetween(starts, end, frames);

  const detected = accepted.map((c, i): PlannedQuestion => {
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

  const plan: Plan = {
    status: detected.length ? 'ok' : 'no-questions',
    message: detected.length ? undefined : NO_QUESTIONS_MESSAGE,
    pageCount: pages.length,
    ignoreZones,
    frontMatter: null,
    endMarker: endLine ? { text: endLine.text, page: endLine.page, top: endLine.top } : null,
    questions: [],
    detected,
    rejectedCandidates: rejected.map(({ candidate: c, reason }) => ({
      number: c.number,
      labelText: c.labelText,
      lineText: c.line.text,
      page: c.line.page,
      top: c.line.top,
      reason,
    })),
    warnings: layoutWarnings(pages),
    layout: layoutOf(pages, marks, frames),
  };
  return withEdits(source, plan, edits, options);
}

// What laying out needs from the Source PDF: page size, printed extents and each page's content band.
function layoutOf(pages: { width: number; height: number }[], marks: Mark[][], bands: { top: number; bottom: number }[]): PlanLayout {
  return {
    pageSize: [pages[0].width, pages[0].height],
    printed: marks.map((page) => page.map((m) => ({ top: m.top, bottom: m.bottom }))),
    bands: bands.map(({ top, bottom }) => ({ top, bottom })),
  };
}

// The Plan with the edits applied to its detected Questions, and its Worksheet, or none when it has no Questions.
async function withEdits(source: PDFDocument, found: Plan, edits: EditorEdits, options: WorksheetOptions): Promise<BuildResult> {
  const layout = found.layout!;
  const questions = applyEditorEdits(found.detected, edits, layout);
  const plan = { ...found, questions, frontMatter: frontMatterFor(questions, layout) };
  return { plan, worksheetPdf: questions.length ? await layOut(source, plan, options) : null };
}

// Lay out the Worksheet for an "ok" Plan.
function layOut(source: PDFDocument, plan: Plan, options: WorksheetOptions): Promise<Uint8Array> {
  const keptFrontMatter = options.keepFrontMatter ? plan.frontMatter : null;
  // Front Matter above the first Question; discarded Questions before any kept one join it.
  const frontBlock: Block = { regions: keptFrontMatter?.regions ?? [], workingSpace: false };
  const blocks: Block[] = options.keepFrontMatter ? [frontBlock] : [];
  let previous = frontBlock;
  for (const q of plan.questions) {
    if (q.discarded) {
      // Not a Question after all: its content runs on from what comes before it.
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
