import type { PdfTextPage } from '../pdf/readPdfText';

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

// Groups pdf.js text items whose baselines nearly match into lines, in reading order.
export function groupTextLines(pages: PdfTextPage[]): TextLine[] {
  const lines: TextLine[] = [];
  for (const page of pages) {
    const items = page.items
      .filter((i) => i.text.trim() !== '')
      .sort((a, b) => a.y - b.y || a.x - b.x);
    const groups: (typeof items)[] = [];
    for (const item of items) {
      const group = groups.at(-1);
      const tolerance = Math.max(2, item.size * 0.3);
      if (group && Math.abs(group[0].y - item.y) <= tolerance) group.push(item);
      else groups.push([item]);
    }
    for (const group of groups) {
      group.sort((a, b) => a.x - b.x);
      let text = '';
      let end = -Infinity;
      for (const item of group) {
        const gap = item.x - end;
        // Adds a space where a visible gap separates two items that don't already have one.
        if (text && gap > item.size * 0.15 && !text.endsWith(' ') && !item.text.startsWith(' ')) text += ' ';
        text += item.text;
        end = item.x + item.width;
      }
      const baseline = Math.max(...group.map((i) => i.y));
      lines.push({
        page: page.pageNumber,
        text: text.replace(/\s+/g, ' ').trim(),
        x: group[0].x,
        baseline,
        // Estimates glyph height as the font size and descenders as a quarter of it.
        top: Math.min(...group.map((i) => i.y - i.size)),
        bottom: Math.max(...group.map((i) => i.y + i.size * 0.25)),
      });
    }
  }
  return lines;
}
