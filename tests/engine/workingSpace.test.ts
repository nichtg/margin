import { describe, expect, it } from 'vitest';
import { buildWorksheet, type WorkingSpaceAmount, type WorkingSpaceStyle } from '../../src/engine';
import { readPdfGraphics } from '../../src/pdf/readPdfGraphics';
import { readVisibleText } from '../support/visibleText';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const LETTER: [number, number] = [612, 792];

/** Three Questions on one US Letter page; label tops are 12pt above each baseline. */
const threeQuestions = () =>
  makeSourcePdf({
    pageSize: LETTER,
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100, size: 12 }, // band 88..126.75 (38.75 tall)
          { text: 'Body one', x: 90, y: 120 },
          { text: 'Question 2', x: 72, y: 300, size: 12 }, // band 288..326.75 (38.75 tall)
          { text: 'Body two', x: 90, y: 320 },
          { text: 'Question 3', x: 72, y: 500, size: 12 }, // band 488..706.75 (218.75 tall)
          { text: 'Body three', x: 90, y: 520 },
          { text: 'Last line of three', x: 90, y: 700 },
        ],
      },
    ],
  });

async function layout(workingSpace: WorkingSpaceAmount) {
  const options = { ...defaultOptions, keepFrontMatter: false, workingSpace };
  const { worksheetPdf } = await buildWorksheet(await threeQuestions(), questionNRuleSet, options, {});
  const pages = await readVisibleText(worksheetPdf!);
  return pages.map((p) => p.items.map((i) => [i.text, Math.round(i.y * 100) / 100]));
}

describe('Working Space amount', () => {
  it('¼ page: a Question shares a page with the one before when both fit with their Working Space', async () => {
    // Page 1: Question 1 at 36..74.75, Working Space 198 to 272.75; Question 2 at 272.75..311.5, Working Space to 509.5.
    // Question 3 (218.75 + 198) does not fit in the 246.5 left, so it starts page 2.
    expect(await layout('quarter')).toEqual([
      [['Question 1', 48], ['Body one', 68], ['Question 2', 284.75], ['Body two', 304.75]],
      [['Question 3', 48], ['Body three', 68], ['Last line of three', 248]],
    ]);
  });

  it('½ page: each of these Questions starts a page, as half a page does not fit below the one before', async () => {
    expect(await layout('half')).toEqual([
      [['Question 1', 48], ['Body one', 68]],
      [['Question 2', 48], ['Body two', 68]],
      [['Question 3', 48], ['Body three', 68], ['Last line of three', 248]],
    ]);
  });

  it('1 page: every Question is followed by a whole blank page', async () => {
    expect(await layout('full')).toEqual([
      [['Question 1', 48], ['Body one', 68]],
      [],
      [['Question 2', 48], ['Body two', 68]],
      [],
      [['Question 3', 48], ['Body three', 68], ['Last line of three', 248]],
      [],
    ]);
  });

  it('own page: every Question starts a new page and the rest of that page is its Working Space', async () => {
    expect(await layout('page')).toEqual([
      [['Question 1', 48], ['Body one', 68]],
      [['Question 2', 48], ['Body two', 68]],
      [['Question 3', 48], ['Body three', 68], ['Last line of three', 248]],
    ]);
  });
});

/** Blank space kept at the top, bottom and sides of each Worksheet page. */
const MARGIN = 36;

async function strokes(workingSpaceStyle: WorkingSpaceStyle, workingSpace: WorkingSpaceAmount = 'half') {
  const options = { ...defaultOptions, keepFrontMatter: false, workingSpace, workingSpaceStyle };
  const { worksheetPdf } = await buildWorksheet(await threeQuestions(), questionNRuleSet, options, {});
  return (await readPdfGraphics(worksheetPdf!)).map((p) => p.graphics.filter((g) => g.kind === 'path'));
}

/**
 * Where the Working Space is with ½ page on threeQuestions: one Question per
 * page, so it runs from the bottom of the Question (the margin plus its
 * height) down 396pt, between the side margins.
 */
const halfPageSpaces = [38.75, 38.75, 218.75].map((h) => ({ left: MARGIN, right: 612 - MARGIN, top: MARGIN + h, bottom: MARGIN + h + 396 }));

const inside = (g: { left: number; right: number; top: number; bottom: number }, r: typeof g) =>
  g.left >= r.left - 0.5 && g.right <= r.right + 0.5 && g.top >= r.top - 0.5 && g.bottom <= r.bottom + 0.5;

describe('Working Space style', () => {
  it('blank draws nothing', async () => {
    expect(await strokes('blank')).toEqual([[], [], []]);
  });

  it('lined draws evenly spaced full-width horizontal lines, only inside Working Space', async () => {
    const pages = await strokes('lined');
    for (const [i, lines] of pages.entries()) {
      expect(lines.length).toBeGreaterThan(10);
      for (const line of lines) {
        expect(inside(line, halfPageSpaces[i])).toBe(true);
        expect(line.top).toBeCloseTo(line.bottom);
        expect([line.left, line.right]).toEqual([MARGIN, 612 - MARGIN]);
      }
      const gaps = lines.slice(1).map((l, j) => Math.round(l.top - lines[j].top));
      expect(new Set(gaps).size).toBe(1);
    }
  });

  it('grid draws horizontal and vertical lines, only inside Working Space', async () => {
    const pages = await strokes('grid');
    for (const [i, lines] of pages.entries()) {
      for (const line of lines) expect(inside(line, halfPageSpaces[i])).toBe(true);
      const vertical = lines.filter((l) => Math.abs(l.left - l.right) < 0.01);
      const horizontal = lines.filter((l) => Math.abs(l.top - l.bottom) < 0.01);
      expect(vertical.length).toBeGreaterThan(10);
      expect(horizontal.length).toBeGreaterThan(10);
      expect(vertical.length + horizontal.length).toBe(lines.length);
    }
  });

  it('own page: lines fill the rest of the page below the Question', async () => {
    const pages = await strokes('lined', 'page');
    const ownPageSpaces = [38.75, 38.75, 218.75].map((h) => ({ left: MARGIN, right: 612 - MARGIN, top: MARGIN + h, bottom: 792 - MARGIN }));
    for (const [i, lines] of pages.entries()) {
      for (const line of lines) expect(inside(line, ownPageSpaces[i])).toBe(true);
      expect(Math.max(...lines.map((l) => l.bottom))).toBeGreaterThan(792 - MARGIN - 30);
    }
  });
});
