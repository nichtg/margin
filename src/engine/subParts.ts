import type { LabelCandidate } from './questionLabels';
import type { TextLine } from './textLines';
import type { QuestionKind } from './types';

export const SUB_PART_STYLES = ['(a)', 'a.', 'a)', '(i)', 'i.', '1.'] as const;

export interface SubPartMarker {
  label: string;
  line: TextLine;
}

interface Found extends SubPartMarker {
  value: number;
  x: number | null;
  lineIndex: number;
}

const ROMAN = '(?=[ivxl])l?x{0,3}(?:ix|iv|v?i{0,3})';
const ROMAN_VALUES: Record<string, number> = { i: 1, v: 5, x: 10, l: 50 };
const romanValue = (numeral: string) => {
  const values = [...numeral].map((ch) => ROMAN_VALUES[ch]);
  return values.reduce((sum, v, k) => sum + (v < (values[k + 1] ?? 0) ? -v : v), 0);
};

const STYLES: Record<(typeof SUB_PART_STYLES)[number], { pattern: RegExp; value: (token: string) => number }> = {
  '(a)': { pattern: /^\(([a-z])\)(?=\s|$)/, value: letterValue },
  'a.': { pattern: /^([a-z])\.(?=\s|$)/, value: letterValue },
  'a)': { pattern: /^([a-z])\)(?=\s|$)/, value: letterValue },
  '(i)': { pattern: new RegExp(`^\\((${ROMAN})\\)(?=\\s|$)`), value: romanValue },
  'i.': { pattern: new RegExp(`^(${ROMAN})\\.(?=\\s|$)`), value: romanValue },
  '1.': { pattern: /^(\d{1,2})\.(?=\s|$)/, value: Number },
};
function letterValue(letter: string) {
  return letter.charCodeAt(0) - 96;
}

const LEVEL_TOLERANCE = 3;

type StyleSpec = (typeof STYLES)[keyof typeof STYLES];

interface StyleMatch {
  markers: Found[];
  x: number;
}

export function findSubParts(
  label: LabelCandidate,
  lines: TextLine[],
  styles: readonly string[],
): { kind: QuestionKind; markers: SubPartMarker[] } {
  let best: StyleMatch | null = null;
  for (const style of styles) {
    const spec = STYLES[style as keyof typeof STYLES];
    const match = spec ? matchStyle(spec, label, lines) : null;
    if (match && (!best || isFurtherOut(match, best))) best = match;
  }
  if (!best) return { kind: 'plain', markers: [] };
  const markers = best.markers;
  return { kind: isMultipleChoice(markers, lines) ? 'mcq' : 'structured', markers: markers.map(({ label, line }) => ({ label, line })) };
}

function matchStyle(spec: StyleSpec, label: LabelCandidate, lines: TextLine[]): StyleMatch | null {
  const labelAt = lines.indexOf(label.line);
  const found: Found[] = [];
  lines.forEach((line, lineIndex) => {
    if (lineIndex < labelAt) return;
    const sameLine = lineIndex === labelAt;
    const text = sameLine ? line.text.slice(label.index + label.labelText.length).trimStart() : line.text;
    const m = spec.pattern.exec(text);
    if (m) found.push({ label: m[0], line, value: spec.value(m[1]), x: sameLine ? null : line.x, lineIndex });
  });

  const lineStarts = found.filter((f) => f.x !== null).map((f) => f.x!);
  if (lineStarts.length === 0) return null;
  const x = Math.min(...lineStarts);
  const markers: Found[] = [];
  for (const f of found) {
    if (f.x !== null && f.x - x > LEVEL_TOLERANCE) continue;
    if (markers.length === 0 || f.value === markers.at(-1)!.value + 1) markers.push(f);
  }
  return markers.length < 2 ? null : { markers, x };
}

function isFurtherOut(match: StyleMatch, best: StyleMatch): boolean {
  if (match.x < best.x - LEVEL_TOLERANCE) return true;
  return Math.abs(match.x - best.x) <= LEVEL_TOLERANCE && match.markers[0].lineIndex < best.markers[0].lineIndex;
}

function isMultipleChoice(markers: Found[], lines: TextLine[]): boolean {
  return markers.every((m, i) => {
    const end = markers[i + 1]?.lineIndex ?? lines.length;
    const texts = lines.slice(m.lineIndex, end).map((l) => l.text);
    texts[0] = texts[0].slice(texts[0].indexOf(m.label) + m.label.length).trim();
    return hasOptionList(texts);
  });
}

const OPTION_A = /^(?:\(A\)|A[.)])(?=\s|$)/;
const OPTION_B = /(?:^|\s)(?:\(B\)|B[.)])(?=\s|$)/;

function hasOptionList(texts: string[]): boolean {
  const first = texts.findIndex((t) => OPTION_A.test(t));
  return first >= 0 && texts.slice(first).some((t) => OPTION_B.test(t));
}
