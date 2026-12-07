import type { PdfTextItem, PdfTextPage } from '../pdf/readPdfText';

// One line of text on a Source PDF page, in top-left page coordinates (points).
export interface TextLine {
  // 1-based page number.
  page: number;
  text: string;
  // Left edge of the line's first item.
  x: number;
  // Baseline of the line.
  baseline: number;
  // Approximate top of the line's tallest glyphs.
  top: number;
  // Approximate bottom of the line's descenders.
  bottom: number;
}


// Items on one line have baselines within this fraction of the font size (and at least 2 points).
const SAME_LINE_TOLERANCE = 0.3;
// A gap wider than this fraction of the font size between two items is a space.
const WORD_GAP = 0.15;
// Descenders reach this fraction of the font size below the baseline.
const DESCENDER = 0.25;

// Groups pdf.js text items whose baselines nearly match into lines, in reading order.
export function groupTextLines(pages: PdfTextPage[]): TextLine[] {
  return pages.flatMap((page) => {
    const items = page.items.filter((i) => i.text.trim() !== '').sort((a, b) => a.y - b.y || a.x - b.x);
    return baselineGroups(items).map((group) => lineOf(page.pageNumber, group));
  });
}

// Items sorted top to bottom, grouped where each one's baseline nearly matches the group's first.
function baselineGroups(items: PdfTextItem[]): PdfTextItem[][] {
  const groups: PdfTextItem[][] = [];
  for (const item of items) {
    const group = groups.at(-1);
    const tolerance = Math.max(2, item.size * SAME_LINE_TOLERANCE);
    if (group && Math.abs(group[0].y - item.y) <= tolerance) group.push(item);
    else groups.push([item]);
  }
  return groups;
}

function lineOf(page: number, group: PdfTextItem[]): TextLine {
  group.sort((a, b) => a.x - b.x);
  return {
    page,
    text: joinedText(group).replace(/\s+/g, ' ').trim(),
    x: group[0].x,
    baseline: Math.max(...group.map((i) => i.y)),
    // Estimates glyph height as the font size.
    top: Math.min(...group.map((i) => i.y - i.size)),
    bottom: Math.max(...group.map((i) => i.y + i.size * DESCENDER)),
  };
}

// The items' text left to right, with a space where a visible gap separates two items that don't already have one.
function joinedText(group: PdfTextItem[]): string {
  let text = '';
  let end = -Infinity;
  for (const item of group) {
    if (text && item.x - end > item.size * WORD_GAP && !text.endsWith(' ') && !item.text.startsWith(' ')) text += ' ';
    text += item.text;
    end = item.x + item.width;
  }
  return text;
}
