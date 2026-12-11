import { frontMatterBefore, regionsBetween, type PageFrame } from './questionRanges';
import type {
  AddedQuestion,
  Band,
  EditorEdits,
  FrontMatter,
  PagePosition,
  Plan,
  PlanLayout,
  PlannedQuestion,
  PlannedSubPart,
  QuestionEdit,
  QuestionId,
  QuestionName,
  RejectedCandidate,
} from './types';

export const isBefore = (a: PagePosition, b: PagePosition) => a.page < b.page || (a.page === b.page && a.top < b.top);

export const samePosition = (a: PagePosition, b: PagePosition) => a.page === b.page && a.top === b.top;

export function startOf(q: PlannedQuestion): PagePosition {
  const first = q.regions[0];
  return first ? { page: first.page, top: first.top } : { page: 1, top: 0 };
}

export function endOf(q: PlannedQuestion): PagePosition {
  const last = q.regions[q.regions.length - 1];
  return last ? { page: last.page, top: last.bottom } : startOf(q);
}

export function insideBand(mark: Band, band: Band): boolean {
  const middle = (mark.top + mark.bottom) / 2;
  return middle >= band.top && middle <= band.bottom;
}

export function framesOf(layout: PlanLayout): PageFrame[] {
  return layout.bands.map((band, i) => ({ page: i + 1, ...band, marks: layout.printed[i].filter((m) => insideBand(m, band)) }));
}

export function placeQuestions(detected: readonly PlannedQuestion[], edits: EditorEdits, layout?: PlanLayout): PlannedQuestion[] {
  if (!layout) return [...detected];
  const frames = framesOf(layout);
  const placed = detected.map((q) => {
    const edit = edits.questions?.[q.id];
    return edit?.start || edit?.end ? fitBetween(q, edit.start ?? startOf(q), edit.end ?? endOf(q), frames) : q;
  });
  const unfitted = new Map(detected.map((q) => [q.id, q]));
  for (const added of edits.added ?? []) {
    if (unfitted.has(added.id)) continue;
    const edit = edits.questions?.[added.id];
    const whole = fromAdded(added, unfitted.get(added.from ?? ''));
    unfitted.set(added.id, whole);
    placed.push(fitBetween(whole, edit?.start ?? added.start, edit?.end ?? added.end, frames));
  }
  const sorted = placed.map((q, i) => ({ q, i })).sort((a, b) => order(a.q, b.q) || a.i - b.i);
  return nameCutParts(sorted.map(({ q }) => q), edits);
}

function nameCutParts(questions: PlannedQuestion[], edits: EditorEdits): PlannedQuestion[] {
  const cuts = new Map((edits.added ?? []).filter((a) => a.from && !a.name && !a.byHand).map((a) => [a.id, a.from!]));
  const rootOf = (id: QuestionId): QuestionId => (cuts.has(id) ? rootOf(cuts.get(id)!) : id);
  const roots = new Map(questions.map((q) => [q.id, q]));
  const lettered = new Map<QuestionId, number>();
  return questions.map((q) => {
    const root = cuts.has(q.id) ? roots.get(rootOf(q.id)) : undefined;
    if (!root) return q;
    const k = lettered.get(root.id) ?? 0;
    lettered.set(root.id, k + 1);
    return { ...q, number: root.number, labelText: `${root.labelText}(${letter(k)})` };
  });
}

const letter = (k: number) => String.fromCharCode(97 + k);

const order = (a: PlannedQuestion, b: PlannedQuestion) => (isBefore(startOf(a), startOf(b)) ? -1 : isBefore(startOf(b), startOf(a)) ? 1 : 0);

function fromAdded(added: AddedQuestion, parent: PlannedQuestion | undefined): PlannedQuestion {
  return {
    id: added.id,
    number: added.name?.number ?? '',
    labelText: added.name?.labelText ?? '',
    regions: [],
    kind: parent?.kind ?? (added.parts?.length ? 'structured' : 'plain'),
    subParts: parent?.subParts ?? markedSubParts(added),
    discarded: false,
  };
}

function markedSubParts(added: AddedQuestion): PlannedSubPart[] {
  if (!added.parts?.length) return [];
  return [added.start, ...added.parts].map((at, k) => ({ label: `(${letter(k)})`, page: at.page, top: at.top, regions: [], split: k > 0 }));
}

function fitBetween(q: PlannedQuestion, start: PagePosition, end: PagePosition, frames: PageFrame[]): PlannedQuestion {
  const [regions] = regionsBetween([start], end, frames);
  const markers = q.subParts.filter((s) => !isBefore(s, start) && isBefore(s, end));
  if (markers.length < 2) return { ...q, regions, kind: 'plain', subParts: [] };
  const pieces = regionsBetween([start, ...markers.slice(1)], end, frames);
  const subParts: PlannedSubPart[] = markers.map((s, k) => ({ ...s, regions: pieces[k], split: k > 0 && s.split }));
  return { ...q, regions, subParts };
}

export function frontMatterFor(questions: readonly PlannedQuestion[], layout: PlanLayout): FrontMatter | null {
  return questions.length ? frontMatterBefore(startOf(questions[0]), framesOf(layout)) : null;
}

export type Edge = 'start' | 'end';

export interface BoundaryMove {
  id: QuestionId;
  edge: Edge;
  to: PagePosition;
}

export type StepDirection = 'earlier' | 'later';

export interface EdgeStep {
  id: QuestionId;
  edge: Edge;
  direction: StepDirection;
}

export function stepBoundary(plan: Plan, edits: EditorEdits, { id, edge, direction }: EdgeStep): EditorEdits {
  const found = plan.questions.findIndex((q) => q.id === id);
  if (found < 0 || !plan.layout) return edits;
  const i = edge === 'end' ? lastRunningOn(plan, found) : found;
  const question = plan.questions[i];
  const next = plan.questions[i + 1];
  const from = edge === 'start' ? startOf(question) : next ? startOf(next) : endOf(question);
  const to = (direction === 'earlier' ? blockBefore : blockAfter)(printedBlocks(plan.layout), from);
  return to ? moveBoundary(plan, edits, { id, edge, to }) : edits;
}

type Block = Band & { page: number };

function printedBlocks(layout: PlanLayout): Block[] {
  return framesOf(layout).flatMap((frame) => {
    const blocks: Block[] = [];
    for (const mark of [...frame.marks].sort((a, b) => a.top - b.top)) {
      const last = blocks.at(-1);
      if (last && mark.top <= last.bottom) last.bottom = Math.max(last.bottom, mark.bottom);
      else blocks.push({ page: frame.page, top: mark.top, bottom: mark.bottom });
    }
    return blocks;
  });
}

const topOf = (block: Block): PagePosition => ({ page: block.page, top: block.top });

function blockBefore(blocks: Block[], from: PagePosition): PagePosition | null {
  const block = blocks.findLast((b) => isBefore(topOf(b), from));
  return block ? topOf(block) : null;
}

function blockAfter(blocks: Block[], from: PagePosition): PagePosition | null {
  const current = blocks.findIndex((b) => !isBefore(topOf(b), from));
  if (current < 0) return null;
  const following = blocks[current + 1];
  return following ? topOf(following) : { page: blocks[current].page, top: blocks[current].bottom };
}

export interface QuestionSplit {
  id: QuestionId;
  at: PagePosition;
  newId: QuestionId;
  name?: QuestionName;
}

export function moveBoundary(plan: Plan, edits: EditorEdits, { id, edge, to }: BoundaryMove): EditorEdits {
  const found = plan.questions.findIndex((q) => q.id === id);
  if (found < 0) return edits;
  if (edge === 'start') return moveBoundaryBelow(plan, edits, found - 1, to);
  const last = lastRunningOn(plan, found);
  const passed = questionsPassed(plan, last, to);
  return passed.length ? joinThrough(plan, edits, passed, to) : moveBoundaryBelow(plan, edits, last, to);
}

function moveBoundaryBelow(plan: Plan, edits: EditorEdits, i: number, to: PagePosition): EditorEdits {
  const above = plan.questions[i];
  const below = plan.questions[i + 1];
  if ((above && !isBefore(startOf(above), to)) || (below && !isBefore(to, endOf(below)))) return edits;
  let next = edits;
  if (above) next = setBoundary(plan, next, { id: above.id, edge: 'end', to });
  if (below) next = setBoundary(plan, next, { id: below.id, edge: 'start', to });
  return next;
}

export function lastRunningOn(plan: Plan, i: number): number {
  let last = i;
  while (plan.questions[last + 1]?.discarded) last++;
  return last;
}

function questionsPassed(plan: Plan, i: number, to: PagePosition): PlannedQuestion[] {
  const below = plan.questions.slice(i + 1);
  const stillAhead = below.findIndex((q) => isBefore(to, endOf(q)));
  return stillAhead < 0 ? below : below.slice(0, stillAhead);
}

function joinThrough(plan: Plan, edits: EditorEdits, passed: PlannedQuestion[], to: PagePosition): EditorEdits {
  const discarded = passed.reduce((next, q) => (q.discarded ? next : discard(next, q.id)), edits);
  return moveBoundary(plan, discarded, { id: passed[passed.length - 1].id, edge: 'end', to });
}

const discard = (edits: EditorEdits, id: QuestionId): EditorEdits => ({ ...edits, questions: { ...edits.questions, [id]: { ...edits.questions?.[id], discarded: true } } });

export function splitQuestion(plan: Plan, edits: EditorEdits, { id, at, newId, name }: QuestionSplit): EditorEdits {
  const q = plan.questions.find((q) => q.id === id);
  if (!q || !isBefore(startOf(q), at) || !isBefore(at, endOf(q))) return edits;
  const added: AddedQuestion = {
    id: newId,
    ...(name ? { name } : {}),
    start: { page: at.page, top: at.top },
    end: boundaryOf(plan, edits, id, 'end'),
    from: id,
  };
  const next = setBoundary(plan, edits, { id, edge: 'end', to: at });
  return { ...next, added: [...(next.added ?? []), added] };
}

export function promoteCandidate(plan: Plan, edits: EditorEdits, candidate: RejectedCandidate, newId: QuestionId): EditorEdits {
  const at = { page: candidate.page, top: candidate.top };
  const name = { number: candidate.number, labelText: candidate.labelText };
  const around = questionAround(plan, at);
  if (around) return splitQuestion(plan, edits, { id: around.id, at, newId, name });
  const end = endFrom(plan, at);
  if (!end) return edits;
  return { ...edits, added: [...(edits.added ?? []), { id: newId, name, start: at, end }] };
}

export function questionAround(plan: Plan, at: PagePosition): PlannedQuestion | undefined {
  return plan.questions.find((q) => isBefore(startOf(q), at) && isBefore(at, endOf(q)));
}

export function endFrom(plan: Plan, at: PagePosition): PagePosition | null {
  const next = plan.questions.find((q) => isBefore(at, startOf(q)));
  if (next) return startOf(next);
  const bands = plan.layout?.bands;
  return bands?.length ? { page: bands.length, top: bands[bands.length - 1].bottom } : null;
}

export function nextQuestionId(edits: EditorEdits): QuestionId {
  const taken = (edits.added ?? []).map((a) => /^e(\d+)$/.exec(a.id)).map((m) => (m ? Number(m[1]) : 0));
  return `e${Math.max(0, ...taken) + 1}`;
}

function detectedBoundary(plan: Plan, id: QuestionId, edge: Edge): PagePosition | null {
  const i = plan.detected.findIndex((q) => q.id === id);
  if (i < 0) return null;
  if (edge === 'start') return startOf(plan.detected[i]);
  const next = plan.detected[i + 1];
  return next ? startOf(next) : endOf(plan.detected[i]);
}

function boundaryOf(plan: Plan, edits: EditorEdits, id: QuestionId, edge: Edge): PagePosition {
  const added = edits.added?.find((a) => a.id === id);
  const found = edits.questions?.[id]?.[edge] ?? added?.[edge] ?? detectedBoundary(plan, id, edge);
  const q = plan.questions.find((q) => q.id === id)!;
  return found ?? (edge === 'start' ? startOf(q) : endOf(q));
}

function setBoundary(plan: Plan, edits: EditorEdits, move: BoundaryMove): EditorEdits {
  const { id, edge, to } = move;
  if (edits.added?.some((a) => a.id === id)) {
    return { ...edits, added: edits.added.map((a) => (a.id === id ? { ...a, [edge]: { page: to.page, top: to.top } } : a)) };
  }
  const edit = withEdge(plan, { ...edits.questions?.[id] }, move);
  const { [id]: _, ...others } = edits.questions ?? {};
  return { ...edits, questions: Object.keys(edit).length ? { ...others, [id]: edit } : others };
}

export function withEdge(plan: Plan, edit: QuestionEdit, { id, edge, to }: BoundaryMove): QuestionEdit {
  const found = detectedBoundary(plan, id, edge);
  const { [edge]: _, ...rest } = edit;
  return found && samePosition(found, to) ? rest : { ...rest, [edge]: { page: to.page, top: to.top } };
}
