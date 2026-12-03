import { openSource } from './openSource';
import { isUnreadable, layoutWarnings, NO_QUESTIONS_MESSAGE, UNREADABLE_MESSAGE } from './problems';
import { acceptInSequence, findLabelCandidates } from './questionLabels';
import { bandsBetween, lineStart } from './questionRanges';
import { renderWorksheet } from './renderWorksheet';
import { groupTextLines } from './textLines';
import type { BuildResult, Plan, ReviewOverrides, RuleSet, WorksheetOptions } from './types';

/**
 * The Engine's single entry point: Source PDF in, Plan and Worksheet out.
 */
export async function buildWorksheet(
  sourcePdf: Uint8Array,
  ruleSet: RuleSet,
  options: WorksheetOptions,
  _reviewOverrides: ReviewOverrides,
): Promise<BuildResult> {
  const opened = await openSource(sourcePdf);
  if (!opened.ok) return { plan: emptyPlan('invalid', 0, opened.message), worksheetPdf: null };
  const { doc: source, pages } = opened;
  if (isUnreadable(pages)) {
    return { plan: emptyPlan('unreadable', pages.length, UNREADABLE_MESSAGE), worksheetPdf: null };
  }

  const lines = groupTextLines(pages);
  const { accepted, rejected } = acceptInSequence(findLabelCandidates(lines, ruleSet), ruleSet);

  const regions = bandsBetween(accepted.map((c) => lineStart(c.line)), pages);
  const plan: Plan = {
    status: 'ok',
    pageCount: pages.length,
    questions: accepted.map((c, i) => ({ number: c.number, labelText: c.labelText, regions: regions[i] })),
    rejectedCandidates: rejected.map(({ candidate: c, reason }) => ({
      number: c.number,
      labelText: c.labelText,
      lineText: c.line.text,
      page: c.line.page,
      top: c.line.top,
      reason,
    })),
    warnings: layoutWarnings(pages),
  };

  if (plan.questions.length === 0) {
    return {
      plan: { ...plan, status: 'no-questions', message: NO_QUESTIONS_MESSAGE },
      worksheetPdf: null,
    };
  }

  const worksheetPdf = await renderWorksheet(source, plan.questions, {
    workingSpace: options.workingSpace,
    pageSize: [pages[0].width, pages[0].height],
  });
  return { plan, worksheetPdf };
}

function emptyPlan(status: Plan['status'], pageCount: number, message?: string): Plan {
  return { status, message, pageCount, questions: [], rejectedCandidates: [], warnings: [] };
}
