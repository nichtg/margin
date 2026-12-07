import { endOf, framesOf, questionAround, samePosition, startOf, type Edge } from '../../engine/boundaries';
import type { PagePosition, Plan, PlannedQuestion, QuestionId, Region, RejectedCandidate, RejectedReason } from '../../engine/types';

// Something drawn over a Source PDF page in the editor. `top` and `bottom` are fractions of the page height.
export type EditorBox =
  | { kind: 'question'; id: QuestionId; top: number; bottom: number; label: string; first: boolean; discarded: boolean }
  // A merged Sub-part shares the Working Space of the one before it.
  | { kind: 'sub-part'; id: QuestionId; top: number; bottom: number; label: string; merged: boolean }
  // A skipped label match; `candidate` is set when the student can make it a question.
  | { kind: 'rejected'; top: number; bottom: number; label: string; candidate: RejectedCandidate | null }
  // Content after the last question's end, which the worksheet leaves out.
  | { kind: 'left-out'; top: number; bottom: number; label: string };

export const LEFT_OUT_LABEL = 'Left out of the worksheet';

const REASONS: Record<RejectedReason, string> = {
  'out-of-sequence': 'out of sequence',
  'not-at-line-start': 'not at the start of a line',
  'in-ignore-zone': 'inside an ignore zone',
};

// Why a label match was not taken as a Question, in words.
export const rejectedReason = (reason: RejectedReason) => REASONS[reason];

const round = (n: number) => Math.round(n * 1000) / 1000;

// A box with the page it is drawn on.
type PlacedBox = { page: number; box: EditorBox };
// A distance down a page, in points, as a fraction of that page's height.
type ToFraction = (page: number, points: number) => number;

// Boxes to draw over each Source PDF page, as fractions of the page height.
export function editorOverlays(plan: Plan, heights: number[]): EditorBox[][] {
  const frac: ToFraction = (page, points) => round(points / heights[page - 1]);
  const pages: EditorBox[][] = heights.map(() => []);
  const placed = [
    ...plan.questions.flatMap((q) => questionBoxes(q, frac)),
    ...rejectedBoxes(plan, frac),
    ...leftOut(plan).map((r): PlacedBox => ({ page: r.page, box: { kind: 'left-out', top: frac(r.page, r.top), bottom: frac(r.page, r.bottom), label: LEFT_OUT_LABEL } })),
  ];
  for (const { page, box } of placed) pages[page - 1]?.push(box);
  return pages;
}

// A box for each of the Question's Regions, each followed by the boxes of the split Sub-parts inside it.
function questionBoxes(q: PlannedQuestion, frac: ToFraction): PlacedBox[] {
  const showSubParts = q.subParts.some((s) => s.split) && !q.discarded;
  return q.regions.flatMap((r, i) => {
    const label = `${q.labelText}${i > 0 ? ' (cont.)' : ''}${q.discarded ? ' (not a question)' : ''}`;
    const region: PlacedBox = {
      page: r.page,
      box: { kind: 'question', id: q.id, top: frac(r.page, r.top), bottom: frac(r.page, r.bottom), label, first: i === 0, discarded: q.discarded },
    };
    return showSubParts ? [region, ...subPartBoxes(q, r, frac)] : [region];
  });
}

// The boxes of the Question's Sub-parts that lie inside one of its Regions.
function subPartBoxes(q: PlannedQuestion, r: Region, frac: ToFraction): PlacedBox[] {
  return q.subParts.flatMap((s, k) =>
    s.regions
      .filter((sr) => sr.page === r.page && sr.top >= r.top && sr.bottom <= r.bottom)
      .map((sr): PlacedBox => ({
        page: sr.page,
        box: { kind: 'sub-part', id: q.id, top: frac(sr.page, sr.top), bottom: frac(sr.page, sr.bottom), label: s.label, merged: k > 0 && !s.split },
      })),
  );
}

// A match the student already made a question starts that question, so it is no longer skipped.
function rejectedBoxes(plan: Plan, frac: ToFraction): PlacedBox[] {
  const starts = plan.questions.map(startOf);
  return plan.rejectedCandidates
    .filter((c) => !starts.some((s) => samePosition(s, c)))
    .map((c) => {
      const top = frac(c.page, c.top);
      const candidate = c.reason === 'in-ignore-zone' ? null : c;
      return { page: c.page, box: { kind: 'rejected', top, bottom: top, label: `“${c.lineText}”: ${rejectedReason(c.reason)}`, candidate } };
    });
}

// Each page's band below the last question's end that still has printed content on it.
function leftOut(plan: Plan): Region[] {
  const last = plan.questions.at(-1);
  if (!last || !plan.layout) return [];
  const end = endOf(last);
  return framesOf(plan.layout).flatMap((frame) => {
    if (frame.page < end.page) return [];
    const top = frame.page === end.page ? Math.max(end.top, frame.top) : frame.top;
    return frame.marks.some((m) => m.top >= top) && top < frame.bottom ? [{ page: frame.page, top, bottom: frame.bottom }] : [];
  });
}

const pagesOf = (q: PlannedQuestion) => q.regions.map((r) => r.page);

// "Page 2", or "Pages 2–3" for a question that runs across pages.
export function pageRange(q: PlannedQuestion): string {
  const pages = pagesOf(q);
  const first = Math.min(...pages);
  const last = Math.max(...pages);
  return first === last ? `Page ${first}` : `Pages ${first}–${last}`;
}

// The plan's warnings about any page the question sits on.
export function questionWarnings(plan: Plan, q: PlannedQuestion): string[] {
  const pages = new Set(pagesOf(q));
  return plan.warnings.filter((w) => w.pages.some((p) => pages.has(p))).map((w) => w.message);
}

// "Page 2 of 5 · 6 questions" for the page in view, or "Question 3 · pages 2–3 · 6 questions" while one is selected.
export function statusLine(plan: Plan, selected: PlannedQuestion | null, pageInView: number, pagesShown: number): string {
  const kept = plan.questions.filter((q) => !q.discarded).length;
  const count = `${kept} ${kept === 1 ? 'question' : 'questions'}`;
  if (selected) return `${selected.labelText} · ${pageRange(selected).toLowerCase()} · ${count}`;
  return `Page ${pageInView} of ${pagesShown} · ${count}`;
}

export const MIN_ZOOM = 50;
export const MAX_ZOOM = 200;

// The zoom one step in (+1) or out (-1), in percent.
export const zoomStep = (zoom: number, direction: 1 | -1) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom + direction * 10));

export type Tool = 'select' | 'move' | 'split' | 'mark';

const TYPING_OR_MENU = 'input, textarea, select, [contenteditable], [role="dialog"], [role="alertdialog"], [role="menu"]';

// Whether a key press can be an editor shortcut: not while typing, in a dialog or menu, or with a modifier key.
export function isShortcut(e: KeyboardEvent): boolean {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return false;
  const target = e.target instanceof Element ? e.target : null;
  return !target?.closest(TYPING_OR_MENU) && !document.querySelector('[role="dialog"], [role="alertdialog"]');
}

// The editor's tools, with the key that picks each one.
export const TOOLS: readonly { tool: Tool; icon: 'pointer' | 'move-v' | 'scissors'; label: string; key: string }[] = [
  { tool: 'select', icon: 'pointer', label: 'Select a question', key: 'V' },
  { tool: 'move', icon: 'move-v', label: 'Move where a question starts or ends', key: 'M' },
  { tool: 'split', icon: 'scissors', label: 'Split here', key: 'S' },
];

// A handle at a question's start or end, for the Move tool.
export interface EdgeHandle {
  edge: Edge;
  at: PagePosition;
  label: string;
}

// The two places a question can be moved from: where it starts and where it ends.
export const questionEdges = (q: PlannedQuestion): EdgeHandle[] => [
  { edge: 'start', at: startOf(q), label: `Start of ${q.labelText}` },
  { edge: 'end', at: endOf(q), label: `End of ${q.labelText}` },
];

// `position` moved `by` points down (or up when negative), running on into the next or previous page.
export function nudge(position: PagePosition, by: number, heights: number[]): PagePosition {
  let { page, top } = position;
  top += by;
  while (top < 0 && page > 1) top += heights[--page - 1];
  while (top > heights[page - 1] && page < heights.length) top -= heights[page++ - 1];
  return { page, top: Math.min(Math.max(top, 0), heights[page - 1]) };
}

// "Page 2, 25% down", for screen readers.
export const positionText = (position: PagePosition, heights: number[]) =>
  `Page ${position.page}, ${Math.round((position.top / heights[position.page - 1]) * 100)}% down`;

// Where the Split tool's line starts: halfway down the question's first region.
export function splitPoint(q: PlannedQuestion): PagePosition {
  const first = q.regions[0];
  return { page: first.page, top: (first.top + first.bottom) / 2 };
}

// The Mark questions tool, offered on papers where Margin found no questions.
export const MARK_TOOL = { tool: 'mark', icon: 'plus', label: 'Mark questions', key: 'Q' } as const;

// Where the mark line starts: where the last question ends, or a tenth of the way down the first page.
export function markPoint(plan: Plan, heights: number[]): PagePosition {
  const last = plan.questions[plan.questions.length - 1];
  return last ? endOf(last) : { page: 1, top: heights[0] / 10 };
}

// What a mark at `at` makes: a sub-part inside the selected question marked by hand, else a question.
export function markTarget(plan: Plan, selected: QuestionId | null, at: PagePosition): 'question' | 'sub-part' {
  const q = questionAround(plan, at);
  return q?.byHand && q.id === selected ? 'sub-part' : 'question';
}
