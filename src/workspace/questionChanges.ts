import { applyEditorEdits, editQuestion } from '../engine/editorEdits';
import { moveBoundary, nextQuestionId, promoteCandidate, questionAround, samePosition, startOf, stepBoundary, type BoundaryMove, type EdgeStep } from '../engine/boundaries';
import { markQuestion, markSubPart, renameQuestion } from '../engine/handMarks';
import { edgePosition, isSameEdge, nudge, type EdgeNudge, type PlacedEdge } from './edgePositions';
import type { EditorEdits, PagePosition, Plan, PlannedQuestion, QuestionEdit, QuestionId, RejectedCandidate } from '../engine/types';

export interface CurrentQuestions {
  plan: Plan;
  edits: EditorEdits;
  selected: QuestionId | null;
  placedEdges: readonly PlacedEdge[];
}

export interface MarkPreview {
  makes: 'question' | 'sub-part';
  ends: string | null;
  starts: string | null;
}

export interface EdgeChange {
  removed: string[];
}

export interface QuestionsChange {
  edits: EditorEdits;
}

export type EditWithoutEdges = Omit<QuestionEdit, 'start' | 'end'>;

type Mark = MarkPreview & QuestionsChange;
type MovedEdge = EdgeChange & QuestionsChange;

interface NudgedEdge extends MovedEdge {
  placedEdges: readonly PlacedEdge[];
}

interface Promotion extends QuestionsChange {
  newQuestion: QuestionId;
}

export const withCurrentQuestions = (built: Plan, edits: EditorEdits): Plan => ({ ...built, questions: questionsWith(built, edits) });

const questionsWith = (plan: Plan, edits: EditorEdits): PlannedQuestion[] => applyEditorEdits(plan.detected, edits, plan.layout);

const questionIn = (plan: Plan, edits: EditorEdits, id: QuestionId): PlannedQuestion | undefined => questionsWith(plan, edits).find((q) => q.id === id);

const looksTheSame = (plan: Plan, edits: EditorEdits): boolean => JSON.stringify(questionsWith(plan, edits)) === JSON.stringify(plan.questions);

const unlessItLooksTheSame = ({ plan, edits }: CurrentQuestions, changed: EditorEdits): EditorEdits => (looksTheSame(plan, changed) ? edits : changed);

export const moveEdge = (current: CurrentQuestions, move: BoundaryMove): MovedEdge => withRemoved(current, moveBoundary(current.plan, current.edits, move));

export const stepEdge = (current: CurrentQuestions, step: EdgeStep): MovedEdge => withRemoved(current, stepBoundary(current.plan, current.edits, step));

const withRemoved = (current: CurrentQuestions, changed: EditorEdits): MovedEdge => ({
  edits: unlessItLooksTheSame(current, changed),
  removed: current.plan.questions.filter((q) => !q.discarded && changed.questions?.[q.id]?.discarded).map((q) => q.labelText),
});

export function nudgeEdge(current: CurrentQuestions, { id, edge, by, pageHeights }: EdgeNudge): NudgedEdge | null {
  const { plan, edits, placedEdges } = current;
  const question = plan.questions.find((q) => q.id === id);
  if (!question) return null;
  const nudged = { id, edge, to: nudge(edgePosition(plan, question, edge, placedEdges), by, pageHeights) };
  if (moveBoundary(plan, edits, nudged) === edits) return null;
  return { ...moveEdge(current, nudged), placedEdges: [...placedEdges.filter((placed) => !isSameEdge(placed, nudged)), nudged] };
}

export function edgesStillPlaced(built: Plan, edits: EditorEdits, placedEdges: readonly PlacedEdge[]): readonly PlacedEdge[] {
  if (!placedEdges.length) return placedEdges;
  const plan = withCurrentQuestions(built, edits);
  return placedEdges.filter((placed) => {
    const again = moveBoundary(plan, edits, placed);
    return again !== edits && looksTheSame(plan, again);
  });
}

export function markAt(current: CurrentQuestions, at: PagePosition): Mark {
  const around = questionAround(current.plan, at);
  return around?.byHand && around.id === current.selected ? markNewSubPart(current, around, at) : markNewQuestion(current, around, at);
}

function markNewSubPart({ plan, edits }: CurrentQuestions, question: PlannedQuestion, at: PagePosition): Mark {
  const marked = markSubPart(plan, edits, question.id, at);
  if (marked === edits) return { makes: 'sub-part', edits, ends: null, starts: null };
  const subParts = questionIn(plan, marked, question.id)?.subParts ?? [];
  const made = subParts.findIndex((subPart) => samePosition(subPart, at));
  return { makes: 'sub-part', edits: marked, ends: subParts[made - 1]?.label ?? null, starts: subParts[made]?.label ?? null };
}

function markNewQuestion({ plan, edits }: CurrentQuestions, cut: PlannedQuestion | undefined, at: PagePosition): Mark {
  const id = nextQuestionId(edits);
  const marked = markQuestion(plan, edits, at, id);
  const made = newQuestionWithContent(plan, marked, id);
  if (!made) return { makes: 'question', edits, ends: null, starts: null };
  const ended = cut && questionIn(plan, marked, cut.id);
  return { makes: 'question', edits: marked, ends: ended?.labelText ?? null, starts: made.labelText };
}

export function promoteMatch({ plan, edits }: CurrentQuestions, match: RejectedCandidate): Promotion {
  const id = nextQuestionId(edits);
  const taken = plan.questions.some((q) => samePosition(startOf(q), match));
  const promoted = taken ? edits : promoteCandidate(plan, edits, match, id);
  return { edits: newQuestionWithContent(plan, promoted, id) ? promoted : edits, newQuestion: id };
}

function newQuestionWithContent(plan: Plan, edits: EditorEdits, id: QuestionId): PlannedQuestion | null {
  const made = questionIn(plan, edits, id);
  return made?.regions.length ? made : null;
}

export const changeQuestion = (current: CurrentQuestions, id: QuestionId, change: EditWithoutEdges): QuestionsChange => ({
  edits: unlessItLooksTheSame(current, editQuestion(current.plan, current.edits, id, change)),
});

export const rename = (current: CurrentQuestions, id: QuestionId, name: string): QuestionsChange => ({
  edits: unlessItLooksTheSame(current, renameQuestion(current.edits, id, name)),
});
