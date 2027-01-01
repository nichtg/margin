import { endOf, lastRunningOn, startOf, type BoundaryMove, type Edge } from '../engine/boundaries';
import type { PagePosition, Plan, PlannedQuestion, QuestionId } from '../engine/types';

export type PlacedEdge = BoundaryMove;

export interface EdgeNudge {
  id: QuestionId;
  edge: Edge;
  by: number;
  pageHeights: number[];
}

export const isSameEdge = (a: Omit<PlacedEdge, 'to'>, b: Omit<PlacedEdge, 'to'>) => a.id === b.id && a.edge === b.edge;

export function edgePosition(plan: Plan, question: PlannedQuestion, edge: Edge, placedEdges: readonly PlacedEdge[]): PagePosition {
  const placed = placedEdges.find((other) => isSameEdge(other, { id: question.id, edge }));
  if (placed) return placed.to;
  if (edge === 'start') return startOf(question);
  const i = plan.questions.findIndex((q) => q.id === question.id);
  return endOf(plan.questions[lastRunningOn(plan, i)] ?? question);
}

export function nudge(position: PagePosition, by: number, heights: number[]): PagePosition {
  let { page, top } = position;
  top += by;
  while (top < 0 && page > 1) top += heights[--page - 1];
  while (top > heights[page - 1] && page < heights.length) top -= heights[page++ - 1];
  return { page, top: Math.min(Math.max(top, 0), heights[page - 1]) };
}
