import { describe, expect, it } from 'vitest';
import { buildWorksheet } from '../../src/engine';
import { readVisibleText } from '../support/visibleText';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { countImagesPerPage } from '../support/pdfImages';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const LETTER: [number, number] = [612, 792];
const HALF_PAGE = 792 / 2;
// Blank space kept at the top and bottom of each Worksheet page.
const MARGIN = 36;
// These tests look at Question layout only.
const options = { ...defaultOptions, keepFrontMatter: false };

// Three Questions on one US Letter page; label tops are 12pt above each baseline.
const threeQuestions = () =>
  makeSourcePdf({
    pageSize: LETTER,
    pages: [
      {
        lines: [
          { text: 'Front matter line', x: 72, y: 50 },
          { text: 'Question 1', x: 72, y: 100, size: 12 }, // band 88..126.75
          { text: 'Body one', x: 90, y: 120 },
          { text: 'Question 2', x: 72, y: 300, size: 12 }, // band 288..326.75
          { text: 'Body two', x: 90, y: 320 },
          { text: 'Question 3', x: 72, y: 500, size: 12 }, // band 488..706.75
          { text: 'Body three', x: 90, y: 520 },
          { text: 'Last line of three', x: 90, y: 700 },
        ],
      },
    ],
  });

describe('the Worksheet', () => {
  it('copies each Question at its original scale, followed by half a page of Working Space, starting a new page when a Question does not fit', async () => {
    const { worksheetPdf } = await buildWorksheet(await threeQuestions(), { ruleSet: questionNRuleSet, options, edits: {} });

    const pages = await readVisibleText(worksheetPdf!);

    expect(pages.map((p) => [p.width, p.height])).toEqual([LETTER, LETTER, LETTER]);
    // Each band is placed at the top margin of its page, so text moves up by the band's top (88, 288, 488) less the margin.
    expect(pages.map((p) => p.items.map((i) => [i.text, i.x, i.y, i.size]))).toEqual([
      [['Question 1', 72, 48, 12], ['Body one', 90, 68, 11]],
      [['Question 2', 72, 48, 12], ['Body two', 90, 68, 11]],
      [['Question 3', 72, 48, 12], ['Body three', 90, 68, 11], ['Last line of three', 90, 248, 11]],
    ]);
  });

  it('keeps Working Space blank below every Question', async () => {
    const { plan, worksheetPdf } = await buildWorksheet(await threeQuestions(), { ruleSet: questionNRuleSet, options, edits: {} });

    const pages = await readVisibleText(worksheetPdf!);

    // On every page, nothing is printed in the half page after the Question's band.
    for (const [i, page] of pages.entries()) {
      const band = plan.questions[i].regions[0];
      const bandHeight = band.bottom - band.top;
      expect(page.height - MARGIN - bandHeight).toBeGreaterThanOrEqual(HALF_PAGE);
      expect(page.items.filter((item) => item.y > MARGIN + bandHeight)).toEqual([]);
    }
  });

  it('gives a Question too tall to leave room for its Working Space a blank page of Working Space after it', async () => {
    const source = await makeSourcePdf({
      pageSize: LETTER,
      pages: [
        {
          lines: [
            { text: 'Question 1', x: 72, y: 100, size: 12 }, // band 88..686.75, about 600 tall
            { text: 'Last line of one.', x: 72, y: 680 },
            { text: 'Question 2', x: 72, y: 700, size: 12 }, // band 688..707
          ],
        },
      ],
    });

    const { worksheetPdf } = await buildWorksheet(source, { ruleSet: questionNRuleSet, options, edits: {} });
    const pages = await readVisibleText(worksheetPdf!);

    expect(pages.map((p) => p.items.map((i) => [i.text, i.y]))).toEqual([
      [['Question 1', 48], ['Last line of one.', 628]],
      [],
      [['Question 2', 48]],
    ]);
  });

  it('scales a crop from a page wider than the Worksheet down to fit its width, so nothing is cut off', async () => {
    const source = await makeSourcePdf({
      pageSize: LETTER,
      pages: [
        { lines: [{ text: 'Question 1', x: 72, y: 100 }] },
        {
          size: [1224, 792], // twice as wide
          lines: [
            { text: 'Question 2', x: 72, y: 100 },
            { text: 'Right edge', x: 1100, y: 140 },
          ],
        },
      ],
    });

    const { worksheetPdf } = await buildWorksheet(source, { ruleSet: questionNRuleSet, options, edits: {} });
    const pages = await readVisibleText(worksheetPdf!);
    const items = pages.flatMap((p) => p.items.map((i) => ({ ...i, pageWidth: p.width })));
    const at = (text: string) => items.find((i) => i.text === text)!;

    expect(items.map((i) => i.text)).toEqual(['Question 1', 'Question 2', 'Right edge']);
    expect(at('Right edge').x + at('Right edge').width).toBeLessThanOrEqual(at('Right edge').pageWidth);
    // Half scale: x 1100 lands at 550, and the text is half its size.
    expect(at('Right edge').x).toBeCloseTo(550, 0);
    expect(at('Right edge').size).toBeCloseTo(5.5, 1);
  });

  it('is vector content, not images', async () => {
    const { worksheetPdf } = await buildWorksheet(await threeQuestions(), { ruleSet: questionNRuleSet, options, edits: {} });

    expect(await countImagesPerPage(worksheetPdf!)).toEqual([0, 0, 0]);
  });
});
