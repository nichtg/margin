import { applyEditorEdits } from '../engine/editorEdits';
import { moveBoundary, nextQuestionId, questionAround, samePosition, stepBoundary, type BoundaryMove, type EdgeStep } from '../engine/boundaries';
import { markQuestion, markSubPart } from '../engine/handMarks';
import type { EditorEdits, PagePosition, Plan, PlannedQuestion, QuestionId } from '../engine/types';

export interface CurrentQuestions {
  plan: Plan;
  edits: EditorEdits;
  selected: QuestionId | null;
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

type Mark = MarkPreview & QuestionsChange;
type MovedEdge = EdgeChange & QuestionsChange;

export const withCurrentQuestions = (built: Plan, edits: EditorEdits): Plan => ({ ...built, questions: questionsWith(built, edits) });

const questionsWith = (plan: Plan, edits: EditorEdits): PlannedQuestion[] => applyEditorEdits(plan.detected, edits, plan.layout);

export const moveEdge = (current: CurrentQuestions, move: BoundaryMove): MovedEdge => movedEdge(current, moveBoundary(current.plan, current.edits, move));

export const stepEdge = (current: CurrentQuestions, step: EdgeStep): MovedEdge => movedEdge(current, stepBoundary(current.plan, current.edits, step));

const movedEdge = ({ plan }: CurrentQuestions, edits: EditorEdits): MovedEdge => ({
  edits,
  removed: plan.questions.filter((q) => !q.discarded && edits.questions?.[q.id]?.discarded).map((q) => q.labelText),
});

export function markAt(current: CurrentQuestions, at: PagePosition): Mark {
  const around = questionAround(current.plan, at);
  return around?.byHand && around.id === current.selected ? subPartMark(current, around, at) : questionMark(current, around, at);
}

function subPartMark({ plan, edits }: CurrentQuestions, question: PlannedQuestion, at: PagePosition): Mark {
  const marked = markSubPart(plan, edits, question.id, at);
  if (marked === edits) return { makes: 'sub-part', edits, ends: null, starts: null };
  const subParts = questionsWith(plan, marked).find((q) => q.id === question.id)?.subParts ?? [];
  const made = subParts.findIndex((subPart) => samePosition(subPart, at));
  return { makes: 'sub-part', edits: marked, ends: subParts[made - 1]?.label ?? null, starts: subParts[made]?.label ?? null };
}

function questionMark({ plan, edits }: CurrentQuestions, cut: PlannedQuestion | undefined, at: PagePosition): Mark {
  const id = nextQuestionId(edits);
  const marked = markQuestion(plan, edits, at, id);
  const questions = questionsWith(plan, marked);
  const made = questions.find((q) => q.id === id);
  if (!made?.regions.length) return { makes: 'question', edits, ends: null, starts: null };
  return { makes: 'question', edits: marked, ends: questions.find((q) => q.id === cut?.id)?.labelText ?? null, starts: made.labelText };
}
