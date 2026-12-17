import type { LabelFix, NearMiss, NumberStyle, QuestionNumber, RejectedReason, RuleSet } from './types';
import type { TextLine } from './textLines';

export interface LabelCandidate {
  line: TextLine;
  number: QuestionNumber;
  labelText: string;
  atLineStart: boolean;
  index: number;
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const STYLE: Record<Exclude<NumberStyle, 'roman'>, (n: string) => string> = {
  '1': (n) => n,
  '1.': (n) => `${n}\\.`,
  '1)': (n) => `${n}\\)`,
  '(1)': (n) => `\\(${n}\\)`,
};

function romanNumeral(letters: string): string {
  const [i, v, x, l, c, d, m] = letters;
  return (
    `(?=[${letters}])${m}{0,3}(?:${c}${m}|${c}${d}|${d}?${c}{0,3})` +
    `(?:${x}${c}|${x}${l}|${l}?${x}{0,3})(?:${i}${x}|${i}${v}|${v}?${i}{0,3})`
  );
}
const ROMAN = `(?<roman>${romanNumeral('IVXLCDM')}|${romanNumeral('ivxlcdm')})`;
const ROMAN_VALUES: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };

function romanValue(numeral: string): number {
  const values = [...numeral.toLowerCase()].map((ch) => ROMAN_VALUES[ch]);
  return values.reduce((sum, v, k) => sum + (v < (values[k + 1] ?? 0) ? -v : v), 0);
}

function labelPattern(label: RuleSet['questionLabel']): RegExp {
  const words = label.words.map((w) => w.trim()).filter(Boolean).map(escapeRegExp);
  const lead = words.length ? `(?:${words.join('|')})\\s*` : '';
  const suffix = label.allowLetterSuffix ? '(?<suffix>[A-Z])?' : '';
  const number = label.numberStyle === 'roman' ? ROMAN : STYLE[label.numberStyle](`(?<num>\\d+)${suffix}`);
  const punctuation = label.trailingPunctuation.length ? label.trailingPunctuation : [''];
  const trailing = `(?:${punctuation.map(escapeRegExp).join('|')})`;
  return new RegExp(`(?<![\\p{L}\\p{N}])${lead}${number}${trailing}(?=\\s|$)`, 'gu');
}

function compileAdvancedPattern(source: string): RegExp {
  try {
    return new RegExp(source, 'gu');
  } catch (e) {
    throw new Error(`The rule set's advanced pattern is not a valid pattern: ${(e as Error).message}`);
  }
}

function questionNumber(text: string | undefined): QuestionNumber | null {
  const m = /^(\d+)([A-Za-z]?)$/.exec(text ?? '');
  return m ? String(Number(m[1])) + m[2].toUpperCase() : null;
}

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

const parseQuestionNumber = (n: QuestionNumber) => {
  const m = /^(\d+)([A-Z]?)$/.exec(n)!;
  return { value: Number(m[1]), letter: m[2] };
};
const nextLetter = (letter: string) => (letter ? String.fromCharCode(letter.charCodeAt(0) + 1) : 'A');

function followsOn(previous: QuestionNumber, next: QuestionNumber): boolean {
  const p = parseQuestionNumber(previous);
  const n = parseQuestionNumber(next);
  return (n.value === p.value + 1 && n.letter === '') || (n.value === p.value && n.letter === nextLetter(p.letter));
}

const NEAR_MISS = /^(?<word>\p{L}+)\s*(?<num>\d+)(?<symbol>[^\s\p{L}\p{N}]*)(?=\s|$)/u;
const GLYPH_WIDTH_FONT_FRACTION = 0.55;
const LINES_TO_TRUST_A_BARE_LABEL = 2;

type QuestionLabel = RuleSet['questionLabel'];

interface NearMissLabel {
  line: TextLine;
  labelText: string;
  word: string;
  number: QuestionNumber;
  symbol: string;
}

export function findNearMisses(lines: TextLine[], candidates: LabelCandidate[], found: QuestionNumber[], ruleSet: RuleSet): NearMiss[] {
  const candidateLines = new Set(candidates.map((candidate) => candidate.line));
  const labels = lines.filter((line) => !candidateLines.has(line)).flatMap((line) => nearMissLabel(line) ?? []);
  const lookalikes = (label: NearMissLabel) => labels.filter((other) => other.word === label.word && other.symbol === label.symbol).length;
  return labels
    .filter((label) => !found.includes(label.number))
    .filter((label) => label.symbol !== '' || lookalikes(label) >= LINES_TO_TRUST_A_BARE_LABEL)
    .map((label) => nearMissOf(label, labelFix(ruleSet.questionLabel, label)));
}

function nearMissLabel(line: TextLine): NearMissLabel | null {
  const m = NEAR_MISS.exec(line.text);
  if (!m) return null;
  const { word, num, symbol } = m.groups!;
  return { line, labelText: m[0], word, number: String(Number(num)), symbol };
}

function labelFix(label: QuestionLabel, nearMiss: NearMissLabel): LabelFix | null {
  if (label.advancedPattern?.trim()) return null;
  const word = label.words.includes(nearMiss.word) ? {} : { word: nearMiss.word };
  const symbol = allowedSymbols(label).includes(nearMiss.symbol) ? {} : { symbol: nearMiss.symbol };
  const fixes: LabelFix[] = [word, { ...word, ...symbol }].filter((fix) => Object.keys(fix).length > 0);
  return fixes.find((fix) => matchesWhole(withLabelFix(label, fix), nearMiss.labelText)) ?? null;
}

export const allowedSymbols = (label: QuestionLabel) => (label.trailingPunctuation.length ? label.trailingPunctuation : ['']);

export const withLabelFix = (label: QuestionLabel, fix: LabelFix): QuestionLabel => ({
  ...label,
  words: fix.word === undefined ? label.words : [...label.words, fix.word],
  trailingPunctuation: fix.symbol === undefined ? label.trailingPunctuation : [...allowedSymbols(label), fix.symbol],
});

const matchesWhole = (label: QuestionLabel, text: string) => labelPattern(label).exec(text)?.[0] === text;

function nearMissOf({ line, labelText, word, number, symbol }: NearMissLabel, fix: LabelFix | null): NearMiss {
  const fontSize = line.baseline - line.top;
  return {
    labelText,
    word,
    number,
    symbol,
    lineText: line.text,
    page: line.page,
    top: line.top,
    bottom: line.bottom,
    left: line.x,
    right: line.x + labelText.length * fontSize * GLYPH_WIDTH_FONT_FRACTION,
    fix,
  };
}
