import type { TextLine } from './textLines';
import type { FrontMatter, Region } from './types';

/** Where something starts in the Source PDF: a page and a distance from its top. */
export interface PagePosition {
  page: number;
  top: number;
}

/** A page's content band (between its Ignore Zones) and what is printed inside it. */
export interface PageFrame {
  page: number;
  height: number;
  top: number;
  bottom: number;
  /** Vertical extents of the text lines, images and paths inside the band. */
  marks: { top: number; bottom: number }[];
}

/** Room (points) left around content when blank space is trimmed off a Region. */
const TRIM_PAD = 4;

/**
 * Cut the content bands of the document into consecutive pieces, one per
 * start position, each running to the next start (or `end`). Each piece has
 * one Region per page it touches, skipping Ignore Zones; blank space at the
 * ends of each Region (other than the very top of a piece) is trimmed, and
 * blank Regions are dropped. Starts must be in reading order.
 */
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

/** Everything before `first`: whole pages, then any content above it on its own page. */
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

/** The position where a line begins. */
export const lineStart = (line: TextLine): PagePosition => ({ page: line.page, top: line.top });

/** Headings are at most this many characters. */
const HEADING_MAX_LENGTH = 60;

/**
 * Where a Question starts: at its label line, or at a heading directly above
 * it. A heading is a short line on the same page, not ending like a sentence,
 * set further apart from the line above it than from the label below it.
 * `floor` is the previous Question's label line, which is never a heading.
 * `lines` are the content lines (outside Ignore Zones) in reading order.
 */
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
