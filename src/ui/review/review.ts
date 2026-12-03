import type { Plan, QuestionNumber, RejectedReason, ReviewOverrides } from '../../engine/types';

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** One line per processed file, e.g. "12 Questions, 3 split". */
export function planSummary(plan: Plan): string {
  if (plan.status !== 'ok') return plan.message ?? plan.status;
  const kept = plan.questions.filter((q) => !q.discarded);
  const split = kept.filter((q) => q.split).length;
  const discarded = plan.questions.length - kept.length;
  return [count(kept.length, 'Question'), split && `${split} split`, discarded && `${discarded} discarded`].filter(Boolean).join(', ');
}

/** Adds the Question to one kind of Review change, or takes it out if it is already there. */
export function toggleOverride(overrides: ReviewOverrides, key: keyof ReviewOverrides, number: QuestionNumber): ReviewOverrides {
  const current = overrides[key] ?? [];
  const next = current.includes(number) ? current.filter((n) => n !== number) : [...current, number];
  return { ...overrides, [key]: next };
}

/** Something drawn over a Review page. `top` and `bottom` are fractions of the page height. */
export type ReviewBox =
  | { kind: 'question'; number: QuestionNumber; top: number; bottom: number; label: string; discarded: boolean }
  | { kind: 'sub-part'; number: QuestionNumber; top: number; bottom: number; label: string }
  | { kind: 'rejected'; top: number; bottom: number; label: string };

const REASONS: Record<RejectedReason, string> = {
  'out-of-sequence': 'out of sequence',
  'not-at-line-start': 'not at the start of a line',
  'in-ignore-zone': 'inside an Ignore Zone',
};

/** Why a label match was not taken as a Question, in words. */
export const rejectedReason = (reason: RejectedReason) => REASONS[reason];

const round = (n: number) => Math.round(n * 1000) / 1000;

/**
 * What to draw over each page of a Source PDF in Review: each Question's part
 * of the page, its Sub-parts when it is split, then rejected label matches.
 * `heights` are the pages' heights in points, in page order.
 */
export function reviewOverlays(plan: Plan, heights: number[]): ReviewBox[][] {
  const pages: ReviewBox[][] = heights.map(() => []);
  const at = (page: number) => pages[page - 1];
  const frac = (page: number, points: number) => round(points / heights[page - 1]);

  for (const q of plan.questions) {
    for (const [i, r] of q.regions.entries()) {
      const label = `${q.labelText}${i > 0 ? ' (cont.)' : ''}${q.discarded ? ' (discarded)' : ''}`;
      at(r.page)?.push({ kind: 'question', number: q.number, top: frac(r.page, r.top), bottom: frac(r.page, r.bottom), label, discarded: q.discarded });
      if (!q.split || q.discarded) continue;
      for (const s of q.subParts) {
        for (const sr of s.regions.filter((sr) => sr.page === r.page && sr.top >= r.top && sr.bottom <= r.bottom)) {
          at(sr.page).push({ kind: 'sub-part', number: q.number, top: frac(sr.page, sr.top), bottom: frac(sr.page, sr.bottom), label: s.label });
        }
      }
    }
  }
  for (const c of plan.rejectedCandidates) {
    const top = frac(c.page, c.top);
    at(c.page)?.push({ kind: 'rejected', top, bottom: top, label: `"${c.lineText}": ${rejectedReason(c.reason)}` });
  }
  return pages;
}
