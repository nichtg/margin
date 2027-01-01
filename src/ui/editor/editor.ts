import { endOf, framesOf, lastRunningOn, moveBoundary, nextQuestionId, questionAround, samePosition, startOf, type Edge, type StepDirection } from '../../engine/boundaries';
import { applyEditorEdits } from '../../engine/editorEdits';
import { markQuestion, markSubPart } from '../../engine/handMarks';
import { EDGE_WORDS, JOIN_WORDS, plural } from '../../workspace/words';
import type { EditorEdits, PagePosition, Plan, PlannedQuestion, QuestionId, Region, RejectedCandidate, RejectedReason } from '../../engine/types';

export type EditorBox =
  | { kind: 'question'; id: QuestionId; top: number; bottom: number; label: string; first: boolean; discarded: boolean }
  | { kind: 'sub-part'; id: QuestionId; top: number; bottom: number; label: string; merged: boolean }
  | { kind: 'rejected'; top: number; bottom: number; label: string; candidate: RejectedCandidate | null }
  | { kind: 'left-out'; top: number; bottom: number; label: string };

export const LEFT_OUT_LABEL = 'Left out of the worksheet';

const REASONS: Record<RejectedReason, string> = {
  'out-of-sequence': 'out of sequence',
  'not-at-line-start': 'not at the start of a line',
  'in-ignore-zone': 'inside an ignore zone',
};

export const rejectedReason = (reason: RejectedReason) => REASONS[reason];

export const round = (n: number) => Math.round(n * 1000) / 1000;

type QuestionMark = Extract<EditorBox, { kind: 'question' | 'sub-part' }>;
type PlacedBox<Box extends EditorBox = EditorBox> = { page: number; box: Box };
type PageFraction = (page: number, points: number) => number;

export function editorOverlays(plan: Plan, heights: number[]): EditorBox[][] {
  const fractionOfPage: PageFraction = (page, points) => round(points / heights[page - 1]);
  const pages: EditorBox[][] = heights.map(() => []);
  const placed = [
    ...plan.questions.flatMap((question) => questionBoxes(question, fractionOfPage)),
    ...rejectedBoxes(plan, fractionOfPage),
    ...leftOut(plan).map((region): PlacedBox => ({ page: region.page, box: { kind: 'left-out', top: fractionOfPage(region.page, region.top), bottom: fractionOfPage(region.page, region.bottom), label: LEFT_OUT_LABEL } })),
  ];
  for (const { page, box } of placed) pages[page - 1]?.push(box);
  return pages;
}

export function questionBoxes(question: PlannedQuestion, fractionOfPage: PageFraction): PlacedBox<QuestionMark>[] {
  if (question.discarded) return [notAQuestionStrip(question, fractionOfPage)];
  const showSubParts = question.subParts.some((subPart) => subPart.split);
  return question.regions.flatMap((region, regionIndex) => {
    const label = `${question.labelText}${regionIndex > 0 ? ' (cont.)' : ''}`;
    const questionBox: PlacedBox<QuestionMark> = {
      page: region.page,
      box: { kind: 'question', id: question.id, top: fractionOfPage(region.page, region.top), bottom: fractionOfPage(region.page, region.bottom), label, first: regionIndex === 0, discarded: false },
    };
    return showSubParts ? [questionBox, ...subPartBoxes(question, region, fractionOfPage)] : [questionBox];
  });
}

function notAQuestionStrip(question: PlannedQuestion, fractionOfPage: PageFraction): PlacedBox<QuestionMark> {
  const { page, top: points } = startOf(question);
  const top = fractionOfPage(page, points);
  return { page, box: { kind: 'question', id: question.id, top, bottom: top, label: question.labelText, first: true, discarded: true } };
}

function subPartBoxes(question: PlannedQuestion, questionRegion: Region, fractionOfPage: PageFraction): PlacedBox<QuestionMark>[] {
  const inside = (region: Region) => region.page === questionRegion.page && region.top >= questionRegion.top && region.bottom <= questionRegion.bottom;
  return question.subParts.flatMap((subPart, subPartIndex) =>
    subPart.regions.filter(inside).map((region): PlacedBox<QuestionMark> => ({
      page: region.page,
      box: { kind: 'sub-part', id: question.id, top: fractionOfPage(region.page, region.top), bottom: fractionOfPage(region.page, region.bottom), label: subPart.label, merged: subPartIndex > 0 && !subPart.split },
    })),
  );
}

function rejectedBoxes(plan: Plan, fractionOfPage: PageFraction): PlacedBox[] {
  const starts = plan.questions.map(startOf);
  return plan.rejectedCandidates
    .filter((rejected) => !starts.some((start) => samePosition(start, rejected)))
    .map((rejected) => {
      const top = fractionOfPage(rejected.page, rejected.top);
      const candidate = rejected.reason === 'in-ignore-zone' ? null : rejected;
      return { page: rejected.page, box: { kind: 'rejected', top, bottom: top, label: `“${rejected.lineText}”: ${rejectedReason(rejected.reason)}`, candidate } };
    });
}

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

export function pageRange(q: PlannedQuestion): string {
  const pages = pagesOf(q);
  const first = Math.min(...pages);
  const last = Math.max(...pages);
  return first === last ? `Page ${first}` : `Pages ${first}–${last}`;
}

export function questionWarnings(plan: Plan, q: PlannedQuestion): string[] {
  const pages = new Set(pagesOf(q));
  return plan.warnings.filter((w) => w.pages.some((p) => pages.has(p))).map((w) => w.message);
}

export function statusLine(plan: Plan, selected: PlannedQuestion | null, pageInView: number, pagesShown: number): string {
  const kept = plan.questions.filter((q) => !q.discarded).length;
  const count = plural(kept, 'question', 'questions');
  if (selected) return `${selected.labelText} · ${pageRange(selected).toLowerCase()} · ${count}`;
  return `Page ${pageInView} of ${pagesShown} · ${count}`;
}

export const MIN_ZOOM = 50;
export const MAX_ZOOM = 200;

export const zoomStep = (zoom: number, direction: 1 | -1) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom + direction * 10));

export function zoomByKey(key: string, zoom: number): number | null {
  if (key === '-') return zoomStep(zoom, -1);
  return key === '+' || key === '=' ? zoomStep(zoom, 1) : null;
}

export type Tool = 'select' | 'move' | 'mark';

export const QUESTION_KEYS = { move: 'M', split: 'S' } as const;

export interface QuestionToolbar {
  toolsHidden: boolean;
  behindRuleSetEditor: boolean;
  moving: boolean;
  onmove: () => void;
  canStep: (edge: Edge, direction: StepDirection) => boolean;
  onstep: (edge: Edge, direction: StepDirection) => void;
  onundo?: () => void;
  onlooksright: () => void;
}

const subPartBoundaries = (q: PlannedQuestion) => q.subParts.map((subPart, subPartIndex) => ({ ...subPart, subPartIndex })).slice(1);

const splitsAtEvery = (q: PlannedQuestion, split: boolean): Record<number, boolean> =>
  Object.fromEntries(subPartBoundaries(q).map((boundary) => [boundary.subPartIndex, split]));

export function subPartActions(q: PlannedQuestion) {
  const boundaries = subPartBoundaries(q);
  return {
    boundaries,
    canSplit: boundaries.some((b) => !b.split),
    canMerge: boundaries.some((b) => b.split),
    splitAll: splitsAtEvery(q, true),
    mergeAll: splitsAtEvery(q, false),
  };
}

const UNDO_KEY = 'Z';

export const UNDO_KEYS = `Control+${UNDO_KEY} Meta+${UNDO_KEY}`;

const DIALOG = '[role="dialog"], [role="alertdialog"]';
const TYPING_OR_MENU = `input, textarea, select, [contenteditable], ${DIALOG}, [role="menu"]`;

export function isShortcut(e: KeyboardEvent): boolean {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return false;
  return awayFromTypingAndDialogs(e);
}

export function isUndoShortcut(e: KeyboardEvent): boolean {
  const undoKeys = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toUpperCase() === UNDO_KEY;
  return !e.defaultPrevented && undoKeys && awayFromTypingAndDialogs(e);
}

function awayFromTypingAndDialogs(e: KeyboardEvent): boolean {
  const target = e.target instanceof Element ? e.target : null;
  return !target?.closest(TYPING_OR_MENU) && !document.querySelector(DIALOG);
}

export interface EdgeSide {
  text: string;
  mine: boolean;
}

export interface EdgeHandle {
  edge: Edge;
  at: PagePosition;
  sides: EdgeSide[];
  label: string;
}

const side = (text: string, mine: boolean): EdgeSide => ({ text, mine });

export interface MovingEdge {
  edge: Edge;
  at: PagePosition;
}

export function questionEdges(plan: Plan, q: PlannedQuestion): EdgeHandle[] {
  const i = plan.questions.findIndex((other) => other.id === q.id);
  const last = i >= 0 ? lastRunningOn(plan, i) : i;
  const above = plan.questions.slice(0, Math.max(i, 0)).findLast((other) => !other.discarded)?.labelText ?? null;
  const below = last >= 0 ? (plan.questions[last + 1]?.labelText ?? null) : null;
  return [
    {
      edge: 'start',
      at: startOf(q),
      sides: [...(above ? [side(EDGE_WORDS.ends(above), false)] : []), side(EDGE_WORDS.starts(q.labelText), true)],
      label: EDGE_WORDS.start(q.labelText, above),
    },
    {
      edge: 'end',
      at: endOf(plan.questions[last] ?? q),
      sides: [side(EDGE_WORDS.ends(q.labelText), true), ...(below ? [side(EDGE_WORDS.starts(below), false)] : [])],
      label: EDGE_WORDS.end(q.labelText, below),
    },
  ];
}

export function removedBy(plan: Plan, edits: EditorEdits): string[] {
  return plan.questions.filter((q) => !q.discarded && edits.questions?.[q.id]?.discarded).map((q) => q.labelText);
}

export function removedNotice(plan: Plan, edits: EditorEdits): string | null {
  const removed = removedBy(plan, edits);
  return removed.length ? JOIN_WORDS.removed(removed) : null;
}

export function edgeSidesWhileMoving(plan: Plan, edits: EditorEdits, q: PlannedQuestion, moving: MovingEdge): EdgeSide[] | null {
  if (moving.edge !== 'end') return null;
  const removed = removedBy(plan, moveBoundary(plan, edits, { id: q.id, edge: moving.edge, to: moving.at }));
  if (!removed.length) return null;
  return [side(EDGE_WORDS.ends(q.labelText), true), side(JOIN_WORDS.removes(removed), false)];
}

export function nudge(position: PagePosition, by: number, heights: number[]): PagePosition {
  let { page, top } = position;
  top += by;
  while (top < 0 && page > 1) top += heights[--page - 1];
  while (top > heights[page - 1] && page < heights.length) top -= heights[page++ - 1];
  return { page, top: Math.min(Math.max(top, 0), heights[page - 1]) };
}

export const positionText = (position: PagePosition, heights: number[]) =>
  `Page ${position.page}, ${Math.round((position.top / heights[position.page - 1]) * 100)}% down`;

export const MARK_TOOL = { tool: 'mark', icon: 'plus', label: 'Mark questions', key: 'Q' } as const;

export function markPoint(plan: Plan, heights: number[]): PagePosition {
  const last = plan.questions[plan.questions.length - 1];
  return last ? endOf(last) : { page: 1, top: heights[0] / 10 };
}

export function markEdge(plan: Plan, edits: EditorEdits, selected: QuestionId | null, at: PagePosition): EdgeSide[] {
  const named = (ending: string | undefined, starting: string | undefined) => [
    ...(ending ? [side(EDGE_WORDS.ends(ending), false)] : []),
    ...(starting ? [side(EDGE_WORDS.starts(starting), true)] : []),
  ];
  if (selected && markTarget(plan, selected, at) === 'sub-part') {
    const parts = applyEditorEdits(plan.detected, markSubPart(plan, edits, selected, at), plan.layout).find((q) => q.id === selected)?.subParts ?? [];
    const k = parts.findIndex((s) => samePosition(s, at));
    return named(parts[k - 1]?.label, parts[k]?.label);
  }
  const id = nextQuestionId(edits);
  const cut = questionAround(plan, at)?.id;
  const after = applyEditorEdits(plan.detected, markQuestion(plan, edits, at, id), plan.layout);
  const made = after.find((q) => q.id === id);
  return made ? named(after.find((q) => q.id === cut)?.labelText, made.labelText) : [];
}

export function markTarget(plan: Plan, selected: QuestionId | null, at: PagePosition): 'question' | 'sub-part' {
  const q = questionAround(plan, at);
  return q?.byHand && q.id === selected ? 'sub-part' : 'question';
}
