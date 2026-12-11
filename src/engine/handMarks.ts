import { endFrom, endOf, isBefore, questionAround, samePosition, splitQuestion, startOf } from './boundaries';
import type { AddedQuestion, EditorEdits, PagePosition, Plan, PlannedQuestion, QuestionId } from './types';

export function markQuestion(plan: Plan, edits: EditorEdits, at: PagePosition, newId: QuestionId): EditorEdits {
  if (!plan.layout || plan.questions.some((q) => samePosition(startOf(q), at))) return edits;
  const mark: AddedQuestion = { id: newId, start: { page: at.page, top: at.top }, end: { page: at.page, top: at.top }, byHand: true };
  const inside = questionAround(plan, at);
  if (inside?.byHand) return cutMarked(plan, edits, inside.id, mark);
  if (inside) return splitQuestion(plan, edits, { id: inside.id, at, newId });
  const end = endFrom(plan, at);
  if (!end) return edits;
  return { ...edits, added: [...(edits.added ?? []), { ...mark, end }] };
}

function cutMarked(plan: Plan, edits: EditorEdits, id: QuestionId, mark: AddedQuestion): EditorEdits {
  const at = mark.start;
  const below = edits.added?.find((a) => a.id === id)?.parts?.filter((p) => isBefore(at, p)) ?? [];
  const split = splitQuestion(plan, edits, { id, at, newId: mark.id });
  const added = (split.added ?? []).map((a) => {
    if (a.id === mark.id) return below.length ? { ...mark, end: a.end, parts: below } : { ...mark, end: a.end };
    return a.id === id && a.parts ? withParts(a, a.parts.filter((p) => isBefore(p, at))) : a;
  });
  return { ...split, added };
}

export function numberMarked(questions: PlannedQuestion[], edits: EditorEdits): PlannedQuestion[] {
  const marked = new Map((edits.added ?? []).filter((a) => a.byHand).map((a) => [a.id, a]));
  let n = 0;
  return questions.map((q) => {
    const added = marked.get(q.id);
    if (!added) return q;
    n++;
    return added.name ? { ...q, byHand: true } : { ...q, number: String(n), labelText: `Question ${n}`, byHand: true };
  });
}

export function renameQuestion(edits: EditorEdits, id: QuestionId, name: string): EditorEdits {
  const marked = edits.added?.find((a) => a.id === id && a.byHand);
  if (!marked) return edits;
  const labelText = name.trim();
  const found = /(\d+)([a-z])?(?![a-z])/i.exec(labelText);
  const number = found ? found[1] + (found[2] ?? '').toUpperCase() : labelText;
  const { name: _, ...rest } = marked;
  const renamed: AddedQuestion = labelText ? { ...rest, name: { labelText, number } } : rest;
  return { ...edits, added: edits.added!.map((a) => (a.id === id ? renamed : a)) };
}

export function markSubPart(plan: Plan, edits: EditorEdits, id: QuestionId, at: PagePosition): EditorEdits {
  const q = plan.questions.find((q) => q.id === id);
  const marked = edits.added?.find((a) => a.id === id && a.byHand);
  if (!q || !marked || !isBefore(startOf(q), at) || !isBefore(at, endOf(q))) return edits;
  if (marked.parts?.some((p) => samePosition(p, at))) return edits;
  const parts = [...(marked.parts ?? []), { page: at.page, top: at.top }].sort((a, b) => (isBefore(a, b) ? -1 : 1));
  return { ...edits, added: edits.added!.map((a) => (a.id === id ? { ...a, parts } : a)) };
}

function withParts(marked: AddedQuestion, parts: PagePosition[]): AddedQuestion {
  const { parts: _, ...rest } = marked;
  return parts.length ? { ...rest, parts } : rest;
}
