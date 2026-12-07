import type { PdfTextItem, PdfTextPage } from '../pdf/readPdfText';

export interface TextLine {
  page: number;
  text: string;
  x: number;
  baseline: number;
  top: number;
  bottom: number;
}

const SAME_LINE_TOLERANCE = 0.3;
const WORD_GAP = 0.15;
const DESCENDER = 0.25;

export function groupTextLines(pages: PdfTextPage[]): TextLine[] {
  return pages.flatMap((page) => {
    const items = page.items.filter((i) => i.text.trim() !== '').sort((a, b) => a.y - b.y || a.x - b.x);
    return baselineGroups(items).map((group) => lineOf(page.pageNumber, group));
  });
}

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
    top: Math.min(...group.map((i) => i.y - i.size)),
    bottom: Math.max(...group.map((i) => i.y + i.size * DESCENDER)),
  };
}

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
