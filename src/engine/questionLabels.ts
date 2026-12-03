import type { QuestionNumber, RejectedReason, RuleSet } from './types';
import type { TextLine } from './textLines';

/** A piece of text that looks like a Question Label. */
export interface LabelCandidate {
  line: TextLine;
  number: QuestionNumber;
  labelText: string;
  /** True when the match starts its line. */
  atLineStart: boolean;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Find every Question Label candidate in the lines.
 *
 * For now this understands only label words followed by an integer
 * ("Question 3"); other Rule Set label options arrive with the matcher ticket.
 */
export function findLabelCandidates(lines: TextLine[], ruleSet: RuleSet): LabelCandidate[] {
  const words = ruleSet.questionLabel.words.length ? ruleSet.questionLabel.words : ['Question'];
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.map(escape).join('|')})\\s*(\\d+)(?![\\p{L}\\p{N}])`, 'gu');
  const candidates: LabelCandidate[] = [];
  for (const line of lines) {
    for (const m of line.text.matchAll(pattern)) {
      candidates.push({ line, number: String(Number(m[1])), labelText: m[0], atLineStart: m.index === 0 });
    }
  }
  return candidates;
}

export interface LabelDecision {
  accepted: LabelCandidate[];
  rejected: { candidate: LabelCandidate; reason: RejectedReason }[];
}

/**
 * Accept candidates that start their line (when the Rule Set asks for that)
 * and follow on from the last accepted Question; the first may be any number.
 */
export function acceptInSequence(candidates: LabelCandidate[], ruleSet: RuleSet): LabelDecision {
  const decision: LabelDecision = { accepted: [], rejected: [] };
  let last: QuestionNumber | null = null;
  for (const candidate of candidates) {
    if (ruleSet.questionLabel.startOfLineOnly && !candidate.atLineStart) {
      decision.rejected.push({ candidate, reason: 'not-at-line-start' });
    } else if (last !== null && !followsOn(last, candidate.number)) {
      decision.rejected.push({ candidate, reason: 'out-of-sequence' });
    } else {
      decision.accepted.push(candidate);
      last = candidate.number;
    }
  }
  return decision;
}

function followsOn(previous: QuestionNumber, next: QuestionNumber): boolean {
  return Number(next) === Number(previous) + 1;
}
