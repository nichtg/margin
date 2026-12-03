import type { NumberStyle, QuestionNumber, RejectedReason, RuleSet } from './types';
import type { TextLine } from './textLines';

/** A piece of text that looks like a Question Label. */
export interface LabelCandidate {
  line: TextLine;
  number: QuestionNumber;
  labelText: string;
  /** True when the match starts its line. */
  atLineStart: boolean;
  /** Where the match starts in the line's text. */
  index: number;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Wrap the number in the brackets or stop its number style asks for. */
const STYLE: Record<Exclude<NumberStyle, 'roman'>, (n: string) => string> = {
  '1': (n) => n,
  '1.': (n) => `${n}\\.`,
  '1)': (n) => `${n}\\)`,
  '(1)': (n) => `\\(${n}\\)`,
};

/** A Roman numeral written with the given letters for 1, 5, 10, 50, 100, 500, 1000. */
function romanNumeral(letters: string): string {
  const [i, v, x, l, c, d, m] = letters;
  return (
    `(?=[${letters}])${m}{0,3}(?:${c}${m}|${c}${d}|${d}?${c}{0,3})` +
    `(?:${x}${c}|${x}${l}|${l}?${x}{0,3})(?:${i}${x}|${i}${v}|${v}?${i}{0,3})`
  );
}
/** A Roman numeral, all upper case or all lower case. */
const ROMAN = `(?<roman>${romanNumeral('IVXLCDM')}|${romanNumeral('ivxlcdm')})`;
const ROMAN_VALUES: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };

function romanValue(numeral: string): number {
  const values = [...numeral.toLowerCase()].map((ch) => ROMAN_VALUES[ch]);
  return values.reduce((sum, v, k) => sum + (v < (values[k + 1] ?? 0) ? -v : v), 0);
}

/**
 * Build the matcher for a Rule Set's Question Label form. Groups: `num`
 * (digits) or `roman`, and `suffix` (the letter suffix, when allowed; Roman
 * numerals take no suffix).
 */
function labelPattern(label: RuleSet['questionLabel']): RegExp {
  const words = label.words.map((w) => w.trim()).filter(Boolean).map(escape);
  const lead = words.length ? `(?:${words.join('|')})\\s*` : '';
  const suffix = label.allowLetterSuffix ? '(?<suffix>[A-Z])?' : '';
  const number = label.numberStyle === 'roman' ? ROMAN : STYLE[label.numberStyle](`(?<num>\\d+)${suffix}`);
  // "Nothing" after the number is written as "" in the list; an empty list means only nothing.
  const punctuation = label.trailingPunctuation.length ? label.trailingPunctuation : [''];
  const trailing = `(?:${punctuation.map(escape).join('|')})`;
  // A label stands apart from its neighbours: nothing word-like before it,
  // and only a space or the end of the line after it.
  return new RegExp(`(?<![\\p{L}\\p{N}])${lead}${number}${trailing}(?=\\s|$)`, 'gu');
}

/** Compile the Rule Set's advanced pattern, which replaces the label form when set. */
function compileAdvancedPattern(source: string): RegExp {
  try {
    return new RegExp(source, 'gu');
  } catch (e) {
    throw new Error(`The Rule Set's advanced pattern is not a valid pattern: ${(e as Error).message}`);
  }
}

/** "7", "07", "7a" become "7", "7", "7A"; anything else is not a Question number. */
function questionNumber(text: string | undefined): QuestionNumber | null {
  const m = /^(\d+)([A-Za-z]?)$/.exec(text ?? '');
  return m ? String(Number(m[1])) + m[2].toUpperCase() : null;
}

/**
 * Find every Question Label candidate in the lines, in reading order.
 *
 * With an advanced pattern, the Question number is its first capture group
 * (digits and an optional letter), or the first digits in the match when it
 * has no groups.
 */
export function findLabelCandidates(lines: TextLine[], ruleSet: RuleSet): LabelCandidate[] {
  const advanced = ruleSet.questionLabel.advancedPattern?.trim();
  const pattern = advanced ? compileAdvancedPattern(advanced) : labelPattern(ruleSet.questionLabel);
  const numberOf = (m: RegExpMatchArray): QuestionNumber | null => {
    if (advanced) return questionNumber(m.length > 1 ? m[1] : /\d+/.exec(m[0])?.[0]);
    if (m.groups!.roman) return String(romanValue(m.groups!.roman));
    return String(Number(m.groups!.num)) + (m.groups!.suffix ?? '');
  };
  const candidates: LabelCandidate[] = [];
  for (const line of lines) {
    for (const m of line.text.matchAll(pattern)) {
      const number = m[0] ? numberOf(m) : null;
      if (number) candidates.push({ line, number, labelText: m[0], atLineStart: m.index === 0, index: m.index! });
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

const parse = (n: QuestionNumber) => {
  const m = /^(\d+)([A-Z]?)$/.exec(n)!;
  return { value: Number(m[1]), letter: m[2] };
};
const nextLetter = (letter: string) => (letter ? String.fromCharCode(letter.charCodeAt(0) + 1) : 'A');

/** After N accept N+1 or NA; after NA accept NB or N+1. */
function followsOn(previous: QuestionNumber, next: QuestionNumber): boolean {
  const p = parse(previous);
  const n = parse(next);
  return (n.value === p.value + 1 && n.letter === '') || (n.value === p.value && n.letter === nextLetter(p.letter));
}
