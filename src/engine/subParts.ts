import type { LabelCandidate } from './questionLabels';
import type { TextLine } from './textLines';
import type { QuestionKind } from './types';

// The Sub-part styles a Rule Set can list.
export const SUB_PART_STYLES = ['(a)', 'a.', 'a)', '(i)', 'i.', '1.'] as const;

// A Sub-part marker that Margin accepted.
export interface SubPartMarker {
  // The marker as printed, e.g. "(a)".
  label: string;
  // The line it starts (or, for the first, may sit inside after the Question Label).
  line: TextLine;
}

interface Found extends SubPartMarker {
  value: number;
  // Left edge, or null for a marker on the Question Label's line.
  x: number | null;
  // Position among the Question's lines.
  lineIndex: number;
}

// Lower-case Roman numerals up to 89; the lookahead stops it matching an empty string.
const ROMAN = '(?=[ivxl])l?x{0,3}(?:ix|iv|v?i{0,3})';
const ROMAN_VALUES: Record<string, number> = { i: 1, v: 5, x: 10, l: 50 };
const romanValue = (numeral: string) => {
  const values = [...numeral].map((ch) => ROMAN_VALUES[ch]);
  return values.reduce((sum, v, k) => sum + (v < (values[k + 1] ?? 0) ? -v : v), 0);
};

// Each style: a matcher for a marker at the start of text, and the marker's place in its sequence.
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

// Markers of one level line up within this many points.
const LEVEL_TOLERANCE = 3;

type StyleSpec = (typeof STYLES)[keyof typeof STYLES];

// One style's markers that number on from each other at their leftmost indent `x`.
interface StyleMatch {
  markers: Found[];
  x: number;
}

// Finds a Question's Sub-parts and kind from its lines, picking the outermost style with two or more markers.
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

// The style's markers from the Question Label on, or null when fewer than two number on from each other.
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
  // Keeps markers at the leftmost indent that number on from the previous one.
  for (const f of found) {
    if (f.x !== null && f.x - x > LEVEL_TOLERANCE) continue;
    if (markers.length === 0 || f.value === markers.at(-1)!.value + 1) markers.push(f);
  }
  return markers.length < 2 ? null : { markers, x };
}

// Prefers the style furthest left, then the one whose first marker comes first.
function isFurtherOut(match: StyleMatch, best: StyleMatch): boolean {
  if (match.x < best.x - LEVEL_TOLERANCE) return true;
  return Math.abs(match.x - best.x) <= LEVEL_TOLERANCE && match.markers[0].lineIndex < best.markers[0].lineIndex;
}

// A Question is multiple-choice when every Sub-part has its own option list.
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

// An option list: a line starting "A." / "A)" / "(A)", then a "B" option on it or a later line.
function hasOptionList(texts: string[]): boolean {
  const first = texts.findIndex((t) => OPTION_A.test(t));
  return first >= 0 && texts.slice(first).some((t) => OPTION_B.test(t));
}
