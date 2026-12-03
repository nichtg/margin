import { readPdfGraphics } from '../pdf/readPdfGraphics';
import { findEndMarker } from './endMarker';
import { contentBand, findIgnoreZones } from './ignoreZones';
import { openForCopying, openSource } from './openSource';
import { pageMarks } from './pageContent';
import { isUnreadable, layoutWarnings, NO_QUESTIONS_MESSAGE, UNREADABLE_MESSAGE } from './sourceChecks';
import { acceptInSequence, findLabelCandidates, type LabelCandidate } from './questionLabels';
import { frontMatterBefore, lineStart, questionStart, regionsBetween, type PageFrame, type PagePosition } from './questionRanges';
import { renderWorksheet, type Block } from './renderWorksheet';
import { findSubParts } from './subParts';
import { groupTextLines, type TextLine } from './textLines';
import type { PDFDocument } from '@cantoo/pdf-lib';
import type { BuildResult, Plan, PlannedQuestion, QuestionKind, RejectedReason, ReviewOverrides, RuleSet, WorksheetOptions } from './types';

/**
 * The Engine's single entry point: Source PDF in, Plan and Worksheet out.
 *
 * Given the Plan an earlier build of the same Source PDF and Rule Set
 * returned, nothing is detected again: the Review overrides are applied to
 * that Plan and the Worksheet is laid out from it.
 */
export async function buildWorksheet(
  sourcePdf: Uint8Array,
  ruleSet: RuleSet,
  options: WorksheetOptions,
  reviewOverrides: ReviewOverrides,
  previousPlan?: Plan,
): Promise<BuildResult> {
  if (previousPlan?.status === 'ok' && previousPlan.layout) {
    const opened = await openForCopying(sourcePdf);
    if (!opened.ok) return { plan: emptyPlan('invalid', 0, opened.message), worksheetPdf: null };
    const plan = { ...previousPlan, questions: previousPlan.questions.map((q) => withOverrides(q, ruleSet, reviewOverrides)) };
    return { plan, worksheetPdf: await layOut(opened.doc, plan, options) };
  }

  const opened = await openSource(sourcePdf);
  if (!opened.ok) return { plan: emptyPlan('invalid', 0, opened.message), worksheetPdf: null };
  const { doc: source, pages } = opened;
  if (isUnreadable(pages)) {
    return { plan: emptyPlan('unreadable', pages.length, UNREADABLE_MESSAGE), worksheetPdf: null };
  }

  const lines = groupTextLines(pages);
  const marks = pageMarks(pages.length, lines, await readPdfGraphics(sourcePdf));
  const heights = pages.map((p) => p.height);

  // Ignore Zones: Question Labels never count as a repeated header or footer.
  const candidates = findLabelCandidates(lines, ruleSet);
  const labelLines = new Set(candidates.filter((c) => c.atLineStart).map((c) => c.line));
  const ignoreZones = findIgnoreZones(ruleSet.ignoreZones, marks, heights, (m) => !!m.line && labelLines.has(m.line));
  const frames: PageFrame[] = pages.map((p, i) => {
    const band = contentBand(ignoreZones, p.pageNumber, p.height);
    const inside = marks[i].filter((m) => (m.top + m.bottom) / 2 >= band.top && (m.top + m.bottom) / 2 <= band.bottom);
    return { page: p.pageNumber, height: p.height, ...band, marks: inside };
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

  const plan: Plan = {
    status: 'ok',
    pageCount: pages.length,
    ignoreZones,
    frontMatter: starts.length ? frontMatterBefore(starts[0], frames) : null,
    endMarker: endLine ? { text: endLine.text, page: endLine.page, top: endLine.top } : null,
    questions: accepted.map((c, i): PlannedQuestion => {
      const stop = starts[i + 1] ?? end;
      const lines = contentLines.filter((l) => !isBefore(l, starts[i]) && isBefore(l, stop));
      const { kind, markers } = findSubParts(c, lines, ruleSet.subPartStyles);
      const pieces = regionsBetween([starts[i], ...markers.slice(1).map((m) => lineStart(m.line))], stop, frames);
      const question = {
        number: c.number,
        labelText: c.labelText,
        regions: regions[i],
        kind,
        subParts: markers.map((m, k) => ({ label: m.label, page: m.line.page, top: m.line.top, regions: pieces[k] })),
        split: false,
        discarded: false,
      };
      return withOverrides(question, ruleSet, reviewOverrides);
    }),
    rejectedCandidates: rejected.map(({ candidate: c, reason }) => ({
      number: c.number,
      labelText: c.labelText,
      lineText: c.line.text,
      page: c.line.page,
      top: c.line.top,
      reason,
    })),
    warnings: layoutWarnings(pages),
    layout: {
      pageSize: [pages[0].width, pages[0].height],
      printed: marks.map((page) => page.map((m) => ({ top: m.top, bottom: m.bottom }))),
    },
  };

  if (plan.questions.length === 0) {
    const { layout: _, ...rest } = plan;
    return { plan: { ...rest, status: 'no-questions', message: NO_QUESTIONS_MESSAGE }, worksheetPdf: null };
  }
  return { plan, worksheetPdf: await layOut(source, plan, options) };
}

/** The Split Policy for this kind of Question, flipped if the student flipped it in Review. */
function withOverrides(q: PlannedQuestion, ruleSet: RuleSet, overrides: ReviewOverrides): PlannedQuestion {
  const policy = SPLIT_POLICY[q.kind](ruleSet);
  const flipped = q.kind !== 'plain' && !!overrides.splitFlips?.includes(q.number);
  return { ...q, split: policy !== flipped, discarded: !!overrides.discarded?.includes(q.number) };
}

const SPLIT_POLICY: Record<QuestionKind, (ruleSet: RuleSet) => boolean> = {
  plain: () => false,
  structured: (r) => r.splitPolicy.structured,
  mcq: (r) => r.splitPolicy.mcq,
};

/** Lay out the Worksheet for an "ok" Plan. */
function layOut(source: PDFDocument, plan: Plan, options: WorksheetOptions): Promise<Uint8Array> {
  const keptFrontMatter = options.keepFrontMatter ? plan.frontMatter : null;
  /** Front Matter above the first Question; discarded Questions before any kept one join it. */
  const frontBlock: Block = { regions: keptFrontMatter?.regions ?? [], workingSpace: false };
  const blocks: Block[] = options.keepFrontMatter ? [frontBlock] : [];
  let previous = frontBlock;
  for (const q of plan.questions) {
    if (q.discarded) {
      // Not a Question after all: its content runs on from what comes before it.
      previous.regions = [...previous.regions, ...q.regions];
      continue;
    }
    const own = q.split ? q.subParts.map((s) => ({ regions: s.regions, workingSpace: true })) : [{ regions: q.regions, workingSpace: true }];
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
    rejectedCandidates: [],
    warnings: [],
  };
}
