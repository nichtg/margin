import type { TextLine } from './textLines';
import type { FrontMatter, PagePosition, Region } from './types';

export type { PagePosition };

export interface PageFrame {
  page: number;
  top: number;
  bottom: number;
  marks: { top: number; bottom: number }[];
}

const TRIM_PAD = 4;

export function regionsBetween(starts: PagePosition[], end: PagePosition, frames: PageFrame[]): Region[][] {
  return starts.map((start, i) => {
    const stop = starts[i + 1] ?? end;
    const regions: Region[] = [];
    for (let page = start.page; page <= stop.page; page++) {
      const frame = frames[page - 1];
      const top = page === start.page ? Math.max(start.top, frame.top) : frame.top;
      const bottom = page === stop.page ? Math.min(stop.top, frame.bottom) : frame.bottom;
      const region = trimToContent(frame, top, bottom, page === start.page);
      if (region) regions.push(region);
    }
    return regions;
  });
}

export function frontMatterBefore(first: PagePosition, frames: PageFrame[]): FrontMatter | null {
  const pages = Array.from({ length: first.page - 1 }, (_, i) => i + 1);
  const frame = frames[first.page - 1];
  const region = trimToContent(frame, frame.top, first.top, false);
  if (pages.length === 0 && !region) return null;
  return { pages, regions: region ? [region] : [] };
}

function trimToContent(frame: PageFrame, top: number, bottom: number, keepTop: boolean): Region | null {
  if (bottom <= top) return null;
  const inside = frame.marks.filter((m) => m.bottom > top && m.top < bottom);
  if (inside.length === 0) return keepTop ? { page: frame.page, top, bottom } : null;
  return {
    page: frame.page,
    top: keepTop ? top : Math.max(top, Math.min(...inside.map((m) => m.top)) - TRIM_PAD),
    bottom: Math.min(bottom, Math.max(...inside.map((m) => m.bottom)) + TRIM_PAD),
  };
}

export const lineStart = (line: TextLine): PagePosition => ({ page: line.page, top: line.top });

const HEADING_MAX_LENGTH = 60;

export function questionStart(label: TextLine, lines: TextLine[], floor: TextLine | null): PagePosition {
  const i = lines.indexOf(label);
  const heading = lines[i - 1];
  const above = lines[i - 2];
  if (
    heading &&
    above &&
    heading !== floor &&
    heading.page === label.page &&
    above.page === label.page &&
    heading.text.length <= HEADING_MAX_LENGTH &&
    !/[.,;!?]$/.test(heading.text) &&
    heading.baseline - above.baseline > 1.4 * (label.baseline - heading.baseline)
  ) {
    return lineStart(heading);
  }
  return lineStart(label);
}
