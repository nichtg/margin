import type { PdfTextPage } from '../pdf/readPdfText';
import { onSameLine } from './textLines';
import type { PlanWarning } from './types';

export const UNREADABLE_MESSAGE =
  'This PDF has no text Margin can read — it is probably a scan. Margin can’t find questions in scanned papers.';
export const NO_QUESTIONS_MESSAGE = 'No questions found — check your rule set';

const MIN_CHARS_PER_PAGE = 5;

export function isUnreadable(pages: PdfTextPage[]): boolean {
  const chars = pages.reduce(
    (sum, page) => sum + page.items.reduce((n, item) => n + item.text.replace(/\s/g, '').length, 0),
    0,
  );
  return chars < MIN_CHARS_PER_PAGE * pages.length;
}

const MIN_COLUMN_LINES = 5;
const MARGIN_TOLERANCE_POINTS = 3;
const MAX_SEGMENT_GAP_FONT_SIZES = 1.5;
const MIN_SEGMENT_PAGE_FRACTION = 0.2;
const MIDDLE_START_PAGE_FRACTION = 0.3;
const MIDDLE_END_PAGE_FRACTION = 0.7;

interface Segment {
  x: number;
  end: number;
  y: number;
}

export function twoColumnPages(pages: PdfTextPage[]): number[] {
  return pages.filter((page) => isTwoColumn(page)).map((page) => page.pageNumber);
}

function isTwoColumn(page: PdfTextPage): boolean {
  const minWidth = page.width * MIN_SEGMENT_PAGE_FRACTION;
  const segments = lineSegments(page).filter((s) => s.end - s.x >= minWidth);
  const middle = segments.filter((s) => s.x >= page.width * MIDDLE_START_PAGE_FRACTION && s.x <= page.width * MIDDLE_END_PAGE_FRACTION);
  for (const anchor of middle) {
    const right = middle.filter((s) => Math.abs(s.x - anchor.x) <= MARGIN_TOLERANCE_POINTS);
    if (right.length < MIN_COLUMN_LINES) continue;
    const top = Math.min(...right.map((s) => s.y));
    const bottom = Math.max(...right.map((s) => s.y));
    const left = segments.filter((s) => s.end <= anchor.x && s.y >= top && s.y <= bottom);
    if (left.length >= MIN_COLUMN_LINES) return true;
  }
  return false;
}

function lineSegments(page: PdfTextPage): Segment[] {
  const items = page.items.filter((i) => i.text.trim() !== '').sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: (typeof items)[] = [];
  for (const item of items) {
    const row = rows.at(-1);
    if (row && onSameLine(row[0], item)) row.push(item);
    else rows.push([item]);
  }
  const segments: Segment[] = [];
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    let current: Segment | null = null;
    for (const item of row) {
      if (current && item.x - current.end <= item.size * MAX_SEGMENT_GAP_FONT_SIZES) {
        current.end = Math.max(current.end, item.x + item.width);
      } else {
        current = { x: item.x, end: item.x + item.width, y: item.y };
        segments.push(current);
      }
    }
  }
  return segments;
}

export function layoutWarnings(pages: PdfTextPage[]): PlanWarning[] {
  const twoColumn = twoColumnPages(pages);
  if (twoColumn.length === 0) return [];
  const which = `${twoColumn.length === 1 ? 'page' : 'pages'} ${twoColumn.join(', ')}`;
  return [
    {
      kind: 'two-column',
      pages: twoColumn,
      message: `This file may be laid out in two columns (${which}), so its worksheet may be wrong.`,
    },
  ];
}
