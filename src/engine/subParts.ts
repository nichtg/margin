import type { LabelCandidate } from './questionLabels';
import type { TextLine } from './textLines';
import type { QuestionKind } from './types';

/** The Sub-part styles a Rule Set can list. */
export const SUB_PART_STYLES = ['(a)', 'a.', 'a)', '(i)', 'i.', '1.'] as const;

/** A Sub-part marker that Margin accepted. */
export interface SubPartMarker {
  /** The marker as printed, e.g. "(a)". */
  label: string;
  /** The line it starts (or, for the first, may sit inside after the Question Label). */
  line: TextLine;
}

interface Found extends SubPartMarker {
  value: number;
  /** Left edge, or null for a marker on the Question Label's line. */
  x: number | null;
  /** Position among the Question's lines. */
  order: number;
}

const ROMAN = '(?=[ivxl])l?x{0,3}(?:ix|iv|v?i{0,3})';
const ROMAN_VALUES: Record<string, number> = { i: 1, v: 5, x: 10, l: 50 };
const romanValue = (numeral: string) => {
  const values = [...numeral].map((ch) => ROMAN_VALUES[ch]);
  return values.reduce((sum, v, k) => sum + (v < (values[k + 1] ?? 0) ? -v : v), 0);
};

/** Each style: a matcher for a marker at the start of text, and the marker's place in its sequence. */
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

/** Markers of one level line up within this many points. */
const LEVEL_TOLERANCE = 3;

/**
 * Find a Question's Sub-parts and its kind. `lines` are the Question's
 * content lines in reading order, starting with its label line (or a heading
 * above it).
 *
 * A marker counts at the start of a line, or straight after the Question
 * Label on its line. For each style, line-start markers must sit at that
 * style's leftmost indent and number on from one another (the first may be
 * any value). Of the styles with at least two such markers, the outermost
 * level wins: the one furthest left, then the one that comes first.
 */
export function findSubParts(
  label: LabelCandidate,
  lines: TextLine[],
  styles: readonly string[],
): { kind: QuestionKind; markers: SubPartMarker[] } {
  const labelAt = lines.indexOf(label.line);
  let best: { markers: Found[]; x: number } | null = null;

  for (const style of styles) {
    const spec = STYLES[style as keyof typeof STYLES];
    if (!spec) continue;
    const found: Found[] = [];
    lines.forEach((line, order) => {
      if (order < labelAt) return;
      const sameLine = order === labelAt;
      const text = sameLine ? line.text.slice(label.index + label.labelText.length).trimStart() : line.text;
      const m = spec.pattern.exec(text);
      if (m) found.push({ label: m[0], line, value: spec.value(m[1]), x: sameLine ? null : line.x, order });
    });

    const lineStarts = found.filter((f) => f.x !== null).map((f) => f.x!);
    if (lineStarts.length === 0) continue;
    const x = Math.min(...lineStarts);
    const markers: Found[] = [];
    for (const f of found) {
      if (f.x !== null && f.x - x > LEVEL_TOLERANCE) continue;
      if (markers.length === 0 || f.value === markers.at(-1)!.value + 1) markers.push(f);
    }
    if (markers.length < 2) continue;
    if (!best || x < best.x - LEVEL_TOLERANCE || (Math.abs(x - best.x) <= LEVEL_TOLERANCE && markers[0].order < best.markers[0].order)) {
      best = { markers, x };
    }
  }

  if (!best) return { kind: 'plain', markers: [] };
  const markers = best.markers;
  const withOptions = markers.every((m, i) => {
    const end = markers[i + 1]?.order ?? lines.length;
    const texts = lines.slice(m.order, end).map((l) => l.text);
    texts[0] = texts[0].slice(texts[0].indexOf(m.label) + m.label.length).trim();
    return hasOptionList(texts);
  });
  return { kind: withOptions ? 'mcq' : 'structured', markers: markers.map(({ label, line }) => ({ label, line })) };
}

const OPTION_A = /^(?:\(A\)|A[.)])(?=\s|$)/;
const OPTION_B = /(?:^|\s)(?:\(B\)|B[.)])(?=\s|$)/;

/** An option list: a line starting "A." / "A)" / "(A)", then a "B" option on it or a later line. */
function hasOptionList(texts: string[]): boolean {
  const first = texts.findIndex((t) => OPTION_A.test(t));
  return first >= 0 && texts.slice(first).some((t) => OPTION_B.test(t));
}
