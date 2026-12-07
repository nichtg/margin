import { frontMatterBefore, regionsBetween, type PageFrame } from './questionRanges';
import type {
  AddedQuestion,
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

// Whether `a` comes before `b` in reading order.
export const isBefore = (a: PagePosition, b: PagePosition) => a.page < b.page || (a.page === b.page && a.top < b.top);

export const samePosition = (a: PagePosition, b: PagePosition) => a.page === b.page && a.top === b.top;

// Where a Question's content starts: the top of its first Region.
export function startOf(q: PlannedQuestion): PagePosition {
  const first = q.regions[0];
  return first ? { page: first.page, top: first.top } : { page: 1, top: 0 };
}

// Where a Question's content ends: the bottom of its last Region.
export function endOf(q: PlannedQuestion): PagePosition {
  const last = q.regions[q.regions.length - 1];
  return last ? { page: last.page, top: last.bottom } : startOf(q);
}

// Whether a mark's vertical midpoint falls inside a page's content band.
export const insideBand = (m: { top: number; bottom: number }, band: { top: number; bottom: number }) =>
  (m.top + m.bottom) / 2 >= band.top && (m.top + m.bottom) / 2 <= band.bottom;

// Each page's content band with the marks inside it, as detection cut them.
export function framesOf(layout: PlanLayout): PageFrame[] {
  return layout.bands.map((band, i) => ({ page: i + 1, ...band, marks: layout.printed[i].filter((m) => insideBand(m, band)) }));
}

// The Questions with moved starts and ends applied and added Questions put in, in reading order.
// Without a layout there is nothing to fit, so the detected Questions come back as they are.
export function placeQuestions(detected: readonly PlannedQuestion[], edits: EditorEdits, layout?: PlanLayout): PlannedQuestion[] {
  if (!layout) return [...detected];
  const frames = framesOf(layout);
  const placed = detected.map((q) => {
    const edit = edits.questions?.[q.id];
    return edit?.start || edit?.end ? fitBetween(q, edit.start ?? startOf(q), edit.end ?? endOf(q), frames) : q;
  });
  // Questions before fitting, so an added Question takes Sub-parts its parent's new end has dropped.
  const unfitted = new Map(detected.map((q) => [q.id, q]));
  for (const added of edits.added ?? []) {
    if (unfitted.has(added.id)) continue;
    const edit = edits.questions?.[added.id];
    const whole = fromAdded(added, unfitted.get(added.from ?? ''));
    unfitted.set(added.id, whole);
    placed.push(fitBetween(whole, edit?.start ?? added.start, edit?.end ?? added.end, frames));
  }
  return placed.map((q, i) => ({ q, i })).sort((a, b) => order(a.q, b.q) || a.i - b.i).map(({ q }) => q);
}

const order = (a: PlannedQuestion, b: PlannedQuestion) => (isBefore(startOf(a), startOf(b)) ? -1 : isBefore(startOf(b), startOf(a)) ? 1 : 0);

// An added Question before it is fitted, carrying the kind and Sub-parts of the Question it came from.
function fromAdded(added: AddedQuestion, parent: PlannedQuestion | undefined): PlannedQuestion {
  return {
    id: added.id,
    // A Question marked by hand without a name is numbered once all are placed.
    number: added.name?.number ?? '',
    labelText: added.name?.labelText ?? '',
    regions: [],
    kind: parent?.kind ?? (added.parts?.length ? 'structured' : 'plain'),
    subParts: parent?.subParts ?? markedSubParts(added),
    discarded: false,
  };
}

// Sub-parts marked by hand, lettered (a), (b)… in page order, with Working Space before each after the first.
function markedSubParts(added: AddedQuestion): PlannedSubPart[] {
  if (!added.parts?.length) return [];
  return [added.start, ...added.parts].map((at, k) => ({ label: `(${String.fromCharCode(97 + k)})`, page: at.page, top: at.top, regions: [], split: k > 0 }));
}

// The Question fitted to run from `start` to `end`, keeping the Sub-parts whose markers fall inside.
function fitBetween(q: PlannedQuestion, start: PagePosition, end: PagePosition, frames: PageFrame[]): PlannedQuestion {
  const [regions] = regionsBetween([start], end, frames);
  const markers = q.subParts.filter((s) => !isBefore(s, start) && isBefore(s, end));
  // One Sub-part alone is no Sub-part: the Question becomes plain.
  if (markers.length < 2) return { ...q, regions, kind: 'plain', subParts: [] };
  // The first Sub-part also holds the stem, so its content starts where the Question does and no Working Space comes before it.
  const pieces = regionsBetween([start, ...markers.slice(1)], end, frames);
  const subParts: PlannedSubPart[] = markers.map((s, k) => ({ ...s, regions: pieces[k], split: k > 0 && s.split }));
  return { ...q, regions, subParts };
}

// Everything before the first Question, as the Questions now stand.
export function frontMatterFor(questions: readonly PlannedQuestion[], layout: PlanLayout): FrontMatter | null {
  return questions.length ? frontMatterBefore(startOf(questions[0]), framesOf(layout)) : null;
}

export type Edge = 'start' | 'end';

// One Question's start or end moved to `to`.
export interface BoundaryMove {
  id: QuestionId;
  edge: Edge;
  to: PagePosition;
}

// Question `id` cut in two at `at`, the second half becoming Question `newId`, named `name` or after the old one.
export interface QuestionSplit {
  id: QuestionId;
  at: PagePosition;
  newId: QuestionId;
  name?: QuestionName;
}

// The edits with one Question's start or end moved to `to`; a boundary between two Questions moves for both.
// A move that would leave either Question empty is refused: the same edits object comes back.
export function moveBoundary(plan: Plan, edits: EditorEdits, { id, edge, to }: BoundaryMove): EditorEdits {
  const i = plan.questions.findIndex((q) => q.id === id);
  if (i < 0) return edits;
  const above = plan.questions[edge === 'start' ? i - 1 : i];
  const below = plan.questions[edge === 'start' ? i : i + 1];
  if ((above && !isBefore(startOf(above), to)) || (below && !isBefore(to, endOf(below)))) return edits;
  let next = edits;
  if (above) next = setBoundary(plan, next, { id: above.id, edge: 'end', to });
  if (below) next = setBoundary(plan, next, { id: below.id, edge: 'start', to });
  return next;
}

// The edits with a Question cut in two: it ends at the cut and the new Question takes the rest.
// A point outside the Question leaves the edits unchanged.
export function splitQuestion(plan: Plan, edits: EditorEdits, { id, at, newId, name }: QuestionSplit): EditorEdits {
  const q = plan.questions.find((q) => q.id === id);
  if (!q || !isBefore(startOf(q), at) || !isBefore(at, endOf(q))) return edits;
  const added: AddedQuestion = {
    id: newId,
    name: name ?? { number: q.number, labelText: `${q.labelText} (split)` },
    start: { page: at.page, top: at.top },
    end: boundaryOf(plan, edits, id, 'end'),
    from: id,
  };
  const next = setBoundary(plan, edits, { id, edge: 'end', to: at });
  return { ...next, added: [...(next.added ?? []), added] };
}

// The edits with a skipped label match made Question `newId`, starting at the match's line.
// Inside a Question it splits that Question there; elsewhere it runs up to the next Question or the end of the paper.
export function promoteCandidate(plan: Plan, edits: EditorEdits, candidate: RejectedCandidate, newId: QuestionId): EditorEdits {
  const at = { page: candidate.page, top: candidate.top };
  const name = { number: candidate.number, labelText: candidate.labelText };
  const around = questionAround(plan, at);
  if (around) return splitQuestion(plan, edits, { id: around.id, at, newId, name });
  const end = endFrom(plan, at);
  if (!end) return edits;
  return { ...edits, added: [...(edits.added ?? []), { id: newId, name, start: at, end }] };
}

// The Question whose content runs past `at`, if any; a Question's own start is not inside it.
export function questionAround(plan: Plan, at: PagePosition): PlannedQuestion | undefined {
  return plan.questions.find((q) => isBefore(startOf(q), at) && isBefore(at, endOf(q)));
}

// Where a Question starting at `at` outside any Question ends: the next Question's start, or the end of the paper.
// Without a layout Margin doesn't know where the paper ends.
export function endFrom(plan: Plan, at: PagePosition): PagePosition | null {
  const next = plan.questions.find((q) => isBefore(at, startOf(q)));
  if (next) return startOf(next);
  const bands = plan.layout?.bands;
  return bands?.length ? { page: bands.length, top: bands[bands.length - 1].bottom } : null;
}

// An id for a new Question that no added Question has yet: "e1", "e2"…
export function nextQuestionId(edits: EditorEdits): QuestionId {
  const taken = (edits.added ?? []).map((a) => /^e(\d+)$/.exec(a.id)).map((m) => (m ? Number(m[1]) : 0));
  return `e${Math.max(0, ...taken) + 1}`;
}

// Where Margin put a detected Question's boundary: an end is the next Question's start, so moving it back matches.
function detectedBoundary(plan: Plan, id: QuestionId, edge: Edge): PagePosition | null {
  const i = plan.detected.findIndex((q) => q.id === id);
  if (i < 0) return null;
  if (edge === 'start') return startOf(plan.detected[i]);
  const next = plan.detected[i + 1];
  return next ? startOf(next) : endOf(plan.detected[i]);
}

// Where a Question's boundary is now, as the edits set it or as Margin found it.
function boundaryOf(plan: Plan, edits: EditorEdits, id: QuestionId, edge: Edge): PagePosition {
  const added = edits.added?.find((a) => a.id === id);
  const found = edits.questions?.[id]?.[edge] ?? added?.[edge] ?? detectedBoundary(plan, id, edge);
  const q = plan.questions.find((q) => q.id === id)!;
  return found ?? (edge === 'start' ? startOf(q) : endOf(q));
}

// The edits with one Question's start or end set; a detected Question's boundary set back where Margin found it is dropped.
function setBoundary(plan: Plan, edits: EditorEdits, move: BoundaryMove): EditorEdits {
  const { id, edge, to } = move;
  if (edits.added?.some((a) => a.id === id)) {
    return { ...edits, added: edits.added.map((a) => (a.id === id ? { ...a, [edge]: { page: to.page, top: to.top } } : a)) };
  }
  const edit = withEdge(plan, { ...edits.questions?.[id] }, move);
  const { [id]: _, ...others } = edits.questions ?? {};
  return { ...edits, questions: Object.keys(edit).length ? { ...others, [id]: edit } : others };
}

// One Question's edit with its start or end set, or dropped when it is back where Margin found it.
export function withEdge(plan: Plan, edit: QuestionEdit, { id, edge, to }: BoundaryMove): QuestionEdit {
  const found = detectedBoundary(plan, id, edge);
  const { [edge]: _, ...rest } = edit;
  return found && samePosition(found, to) ? rest : { ...rest, [edge]: { page: to.page, top: to.top } };
}
