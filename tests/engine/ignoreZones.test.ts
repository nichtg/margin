import { describe, expect, it } from 'vitest';
import { buildWorksheet, type Plan } from '../../src/engine';
import { readVisibleText } from '../support/visibleText';
import { makeSourcePdf, type FixturePage, type FixtureRepeat } from '../fixtures/sourcePdf';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const PAGE_HEIGHT = 841.89;
const build = (source: Uint8Array) => buildWorksheet(source, { ruleSet: questionNRuleSet, options: defaultOptions, edits: {} });

// Three pages of Questions, one crossing each page break.
const threePages: FixturePage[] = [
  {
    lines: [
      { text: 'Question 1', x: 72, y: 150 },
      { text: 'Body of one', x: 72, y: 170 },
      { text: 'Question 2', x: 72, y: 600 },
      { text: 'Two starts here', x: 72, y: 700 },
    ],
  },
  {
    lines: [
      { text: 'Two continues here', x: 72, y: 150 },
      { text: 'Question 3', x: 72, y: 400 },
      { text: 'Three, page two', x: 72, y: 700 },
    ],
  },
  {
    lines: [
      { text: 'Three, page three', x: 72, y: 150 },
      { text: 'Question 4', x: 72, y: 400 },
      { text: 'Four', x: 72, y: 420 },
    ],
  },
];

const withRepeat = (header: FixtureRepeat | undefined, footer: FixtureRepeat | undefined) =>
  makeSourcePdf({ pages: threePages, header, footer });

// Every Region of every Question stays clear of [from, to] on each page.
function expectQuestionsClearOf(plan: Plan, from: number, to: number) {
  for (const q of plan.questions) {
    for (const r of q.regions) expect(r.bottom <= from || r.top >= to, `Q${q.number} p${r.page} ${r.top}..${r.bottom}`).toBe(true);
  }
}

describe('Ignore Zones (Auto)', () => {
  it('finds a "Page N of M" footer repeated on every page and keeps it out of every Question', async () => {
    const source = await withRepeat(undefined, {
      lines: [{ text: 'Page {page} of {pages}    Course Tutorial 4', x: 72, y: 810, size: 9 }],
    });

    const { plan } = await build(source);

    expect(plan.ignoreZones).toEqual({
      mode: 'auto',
      zones: [{ edge: 'bottom', depth: expect.closeTo(PAGE_HEIGHT - 801, -1), pages: [1, 2, 3] }],
    });
    expect(plan.questions.map((q) => q.number)).toEqual(['1', '2', '3', '4']);
    expectQuestionsClearOf(plan, 801, PAGE_HEIGHT);
  });

  it('finds a logo and title header repeated on every page', async () => {
    const source = await withRepeat(
      {
        images: [{ x: 60, y: 30, width: 60, height: 40 }],
        lines: [{ text: 'CS2100 Computer Organisation', x: 140, y: 55, size: 14 }],
      },
      undefined,
    );

    const { plan } = await build(source);

    expect(plan.ignoreZones.zones).toEqual([{ edge: 'top', depth: expect.closeTo(72, -1), pages: [1, 2, 3] }]);
    expectQuestionsClearOf(plan, 0, 70);
  });

  it('finds a centred page number whose position shifts with its digits', async () => {
    const pages = Array.from({ length: 12 }, (_, i): FixturePage => ({
      lines: [
        { text: `Question ${i + 1}`, x: 72, y: 150 },
        { text: 'Some working', x: 72, y: 170 },
        { text: String(i + 1), x: i + 1 < 10 ? 295 : 292, y: 800, size: 10 },
      ],
    }));
    const source = await makeSourcePdf({ pages });

    const { plan } = await build(source);

    expect(plan.ignoreZones.zones).toEqual([
      { edge: 'bottom', depth: expect.closeTo(PAGE_HEIGHT - 790, -1), pages: Array.from({ length: 12 }, (_, i) => i + 1) },
    ]);
    expect(plan.questions).toHaveLength(12);
    expectQuestionsClearOf(plan, 790, PAGE_HEIGHT);
  });

  it('finds an "N | Page" footer with a rule above it', async () => {
    const source = await withRepeat(undefined, {
      rules: [{ x1: 72, x2: 523, y: 785 }],
      lines: [{ text: '{page} | Page', x: 480, y: 805, size: 9 }],
    });

    const { plan } = await build(source);

    expect(plan.ignoreZones.zones).toEqual([{ edge: 'bottom', depth: expect.closeTo(PAGE_HEIGHT - 784, -1), pages: [1, 2, 3] }]);
    expectQuestionsClearOf(plan, 784, PAGE_HEIGHT);
  });

  it('ignores nothing when nothing repeats on most pages', async () => {
    const pages = structuredClone(threePages);
    pages[1].lines!.push({ text: 'Turn over', x: 72, y: 810 });
    pages[2].lines!.push({ text: 'Formula sheet overleaf', x: 72, y: 40 });
    const source = await makeSourcePdf({ pages });

    const { plan } = await build(source);

    expect(plan.ignoreZones).toEqual({ mode: 'auto', zones: [] });
    expect(plan.questions.at(-1)!.regions.at(-1)!.bottom).toBeGreaterThan(420);
  });

  it('ignores nothing in a one-page Source PDF', async () => {
    const source = await makeSourcePdf({ pages: [threePages[0]], footer: { lines: [{ text: 'Page 1 of 1', x: 72, y: 810 }] } });

    const { plan } = await build(source);

    expect(plan.ignoreZones.zones).toEqual([]);
  });

  it('never treats Question Labels that sit in the same place on every page as a header', async () => {
    const pages = Array.from({ length: 3 }, (_, i): FixturePage => ({
      lines: [
        { text: `Question ${i + 1}`, x: 72, y: 60 },
        { text: 'Body', x: 72, y: 80 },
      ],
    }));
    const source = await makeSourcePdf({ pages });

    const { plan } = await build(source);

    expect(plan.ignoreZones.zones).toEqual([]);
    expect(plan.questions.map((q) => q.number)).toEqual(['1', '2', '3']);
  });

  it('leaves a zone off a page where it would cut other content, such as a cover page title', async () => {
    const pages = structuredClone(threePages);
    pages.unshift({ lines: [{ text: 'Final Examination', x: 200, y: 50, size: 20 }, { text: 'Instructions', x: 72, y: 300 }] });
    const source = await makeSourcePdf({
      pages: pages.map((p, i) => (i === 0 ? p : { ...p, lines: [...p.lines!, { text: 'CS2100 Tutorial', x: 72, y: 50 }] })),
    });

    const { plan } = await build(source);

    expect(plan.ignoreZones.zones).toEqual([{ edge: 'top', depth: expect.closeTo(55, -1), pages: [2, 3, 4] }]);
  });

  it('keeps header and footer text out of every Question on the Worksheet', async () => {
    const source = await withRepeat(
      { images: [{ x: 60, y: 30, width: 60, height: 40 }], lines: [{ text: 'CS2100 Tutorial 4', x: 140, y: 55 }] },
      { lines: [{ text: 'Page {page} of {pages}', x: 72, y: 810, size: 9 }] },
    );

    const { worksheetPdf } = await buildWorksheet(source, { ruleSet: questionNRuleSet, options: { ...defaultOptions, keepFrontMatter: false }, edits: {} });
    const text = (await readVisibleText(worksheetPdf!)).flatMap((p) => p.items.map((i) => i.text));

    expect(text).toEqual([
      'Question 1',
      'Body of one',
      'Question 2',
      'Two starts here',
      'Two continues here',
      'Question 3',
      'Three, page two',
      'Three, page three',
      'Question 4',
      'Four',
    ]);
  });
});

describe('Ignore Zones (Manual)', () => {
  it('replace Auto completely, and a label inside one is rejected', async () => {
    const source = await withRepeat(undefined, { lines: [{ text: 'Page {page} of {pages}', x: 72, y: 810, size: 9 }] });
    const ruleSet = { ...questionNRuleSet, ignoreZones: { mode: 'manual' as const, top: 0.2, bottom: 0 } };

    const { plan } = await buildWorksheet(source, { ruleSet, options: defaultOptions, edits: {} });

    expect(plan.ignoreZones).toEqual({ mode: 'manual', zones: [{ edge: 'top', depth: expect.closeTo(168.38, 1), pages: [1, 2, 3] }] });
    expect(plan.questions.map((q) => q.number)).toEqual(['2', '3', '4']);
    expect(plan.rejectedCandidates).toEqual([expect.objectContaining({ number: '1', reason: 'in-ignore-zone' })]);
  });

  it("measures each band as a fraction of each page's own height", async () => {
    const landscape: [number, number] = [841.89, 595.28];
    const source = await makeSourcePdf({
      pages: [
        { lines: [{ text: 'Question 1', x: 72, y: 200 }] },
        { size: landscape, lines: [{ text: 'Question 2', x: 72, y: 130 }] },
      ],
    });
    const ruleSet = { ...questionNRuleSet, ignoreZones: { mode: 'manual' as const, top: 0.2, bottom: 0 } };

    const { plan } = await buildWorksheet(source, { ruleSet, options: defaultOptions, edits: {} });

    expect(plan.ignoreZones.zones).toEqual([
      { edge: 'top', depth: expect.closeTo(168.38, 1), pages: [1] },
      { edge: 'top', depth: expect.closeTo(119.06, 1), pages: [2] },
    ]);
    expect(plan.questions.map((q) => q.number)).toEqual(['1', '2']);
  });

  it('with no bands, ignore nothing even where Auto would find a footer', async () => {
    const source = await withRepeat(undefined, { lines: [{ text: 'Page {page} of {pages}', x: 72, y: 810, size: 9 }] });
    const ruleSet = { ...questionNRuleSet, ignoreZones: { mode: 'manual' as const, top: 0, bottom: 0 } };

    const { plan } = await buildWorksheet(source, { ruleSet, options: defaultOptions, edits: {} });

    expect(plan.ignoreZones).toEqual({ mode: 'manual', zones: [] });
    const lastRegion = plan.questions[3].regions.at(-1)!;
    expect(lastRegion.bottom).toBeGreaterThan(810);
  });

  it('a bottom band keeps everything below its edge out of every Question', async () => {
    const source = await withRepeat(undefined, undefined);
    const ruleSet = { ...questionNRuleSet, ignoreZones: { mode: 'manual' as const, top: 0, bottom: 0.25 } };

    const { plan } = await buildWorksheet(source, { ruleSet, options: defaultOptions, edits: {} });

    expect(plan.ignoreZones.zones).toEqual([{ edge: 'bottom', depth: expect.closeTo(210.47, 1), pages: [1, 2, 3] }]);
    expectQuestionsClearOf(plan, 631.42, PAGE_HEIGHT);
    expect(plan.questions.map((q) => q.number)).toEqual(['1', '2', '3', '4']);
  });
});
