import { describe, expect, it } from 'vitest';
import { buildWorksheet, type RuleSet, type WorkingSpaceAmount, type WorksheetOptions } from '../../src/engine';
import { readPdfText, type PdfTextPage } from '../../src/pdf/readPdfText';
import type { WorksheetPageLayout } from '../../src/engine/worksheetLayout';
import type { PreviewBox } from '../../src/ui/ruleSets/preview';
import { affectedView, changedWorkingSpaces, previewSummary, switchNote, worksheetPreview } from '../../src/ui/ruleSets/worksheetPreview';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { questionNRuleSet } from '../support/ruleSets';
import { readVisibleText } from '../support/visibleText';

const LETTER: [number, number] = [612, 792];

const paper = () =>
  makeSourcePdf({
    pageSize: LETTER,
    pages: [
      {
        lines: [
          { text: 'Course cover', x: 72, y: 100, size: 14 },
          { text: 'Answer every question.', x: 72, y: 140 },
        ],
      },
      {
        lines: [
          { text: 'Read the instructions.', x: 72, y: 60 },
          { text: 'Question 1', x: 72, y: 100, size: 12 },
          { text: 'Stem of one', x: 90, y: 120 },
          { text: '(a) Part a of one', x: 90, y: 160 },
          { text: 'More of part a', x: 90, y: 180 },
          { text: '(b) Part b of one', x: 90, y: 260 },
          { text: 'More of part b', x: 90, y: 280 },
          { text: 'Question 2', x: 72, y: 420, size: 12 },
          { text: 'Body two', x: 90, y: 440 },
          { text: 'Last line of two', x: 90, y: 600 },
        ],
      },
    ],
  });

interface Settings {
  workingSpace: WorkingSpaceAmount;
  keepFrontMatter: boolean;
  split: boolean;
}

async function both({ workingSpace, keepFrontMatter, split }: Settings) {
  const ruleSet: RuleSet = { ...questionNRuleSet, splitPolicy: { structured: split, mcq: false } };
  const options: WorksheetOptions = { workingSpace, workingSpaceStyle: 'blank', keepFrontMatter };
  const source = await paper();
  const sourceText = await allText(source);
  const { plan, worksheetPdf } = await buildWorksheet(source, { ruleSet, options, edits: {} });
  const preview = worksheetPreview(plan, options, sourceText.map((p) => p.width));
  const [visible, copied] = await Promise.all([readVisibleText(worksheetPdf!), allText(worksheetPdf!)]);
  const real = visible.map((page, i) => (preview[i]?.sourcePage ? copied[i] : page));
  return { preview, sourceText, real };
}

const allText = async (pdf: Uint8Array) =>
  (await readPdfText(pdf.slice())).map((p) => ({ ...p, items: p.items.filter((i) => i.text.trim() !== '') }));

const round = (n: number) => Math.round(n * 10) / 10;

function textShownBy(pages: WorksheetPageLayout[], source: PdfTextPage[]) {
  return pages.map((page) => {
    if (page.sourcePage !== null) return source[page.sourcePage - 1].items.map((i) => [i.text, round(i.y)]);
    return page.slices.flatMap((slice) =>
      source[slice.page - 1].items.filter((i) => i.y >= slice.top && i.y < slice.bottom).map((i) => [i.text, round(slice.y + (i.y - slice.top) * slice.scale)]),
    );
  });
}

const foundBoxes = (labels: string): PreviewBox[][] => [labels.split(' ').map((label) => ({ kind: 'question', top: 0, bottom: 1, label, workingSpaces: null }))];

const labels = (pages: WorksheetPageLayout[]) => pages.map((p) => p.workingSpaces.map((w) => w.label));

describe('the Worksheet view of the Rule Set preview', () => {
  const cases: Settings[] = [];
  for (const workingSpace of ['quarter', 'half', 'page', 'full'] as const)
    for (const keepFrontMatter of [true, false]) for (const split of [true, false]) cases.push({ workingSpace, keepFrontMatter, split });

  it.each(cases)('puts every line where the real Worksheet does: %o', async (settings) => {
    const { preview, sourceText, real } = await both(settings);

    expect(textShownBy(preview, sourceText)).toEqual(real.map((p) => p.items.map((i) => [i.text, round(i.y)])));
  });

  it('labels each Working Space with its Question, and each split Sub-part with its own', async () => {
    const joined = await both({ workingSpace: 'full', keepFrontMatter: false, split: false });
    const split = await both({ workingSpace: 'full', keepFrontMatter: false, split: true });

    expect(labels(joined.preview)).toEqual([[], ['1'], [], ['2']]);
    expect(labels(split.preview)).toEqual([[], ['1(a)'], [], ['1(b)'], [], ['2']]);
  });

  it('starts with the cover page only when it is kept', async () => {
    const kept = await both({ workingSpace: 'page', keepFrontMatter: true, split: false });
    const left = await both({ workingSpace: 'page', keepFrontMatter: false, split: false });

    expect(kept.preview[0].sourcePage).toBe(1);
    expect(left.preview.every((p) => p.sourcePage === null)).toBe(true);
    expect(kept.preview.length).toBeGreaterThan(left.preview.length);
  });

  it('shows nothing when the paper finds no questions', async () => {
    const { plan } = await buildWorksheet(await paper(), {
      ruleSet: { ...questionNRuleSet, questionLabel: { ...questionNRuleSet.questionLabel, words: ['Problem'] } },
      options: { workingSpace: 'half', workingSpaceStyle: 'blank', keepFrontMatter: true },
      edits: {},
    });

    expect(worksheetPreview(plan, { workingSpace: 'half', keepFrontMatter: true }, [612, 612])).toEqual([]);
  });
});

const page = (...spaces: [string, number, number][]): WorksheetPageLayout => ({
  sourcePage: null,
  slices: [],
  workingSpaces: spaces.map(([label, top, bottom]) => ({ label, top, bottom })),
});

describe('what a rule set change shows', () => {
  it('flashes the Working Spaces that moved, grew or appeared, and not the ones that stayed', () => {
    const before = [page(['1', 100, 300], ['2', 400, 600])];
    const after = [page(['1', 100, 300], ['2', 400, 750]), page(['3', 36, 236])];

    expect(changedWorkingSpaces(before, after)).toEqual(new Set(['2', '3']));
    expect(changedWorkingSpaces(after, after)).toEqual(new Set());
  });

  it('flashes a Working Space that moved to another page', () => {
    expect(changedWorkingSpaces([page(['1', 100, 300])], [page(), page(['1', 100, 300])])).toEqual(new Set(['1']));
  });

  const ruleSet = questionNRuleSet;
  const views = (found: string, worksheet: WorksheetPageLayout[]) => ({ found: foundBoxes(found), worksheet });

  it('offers the worksheet when a change shows only there', () => {
    const after = { ...ruleSet, defaults: { ...ruleSet.defaults, workingSpace: 'full' as const } };

    expect(switchNote('found', { ruleSet, ...views('q', [page(['1', 1, 2])]) }, { ruleSet: after, ...views('q', [page(['1', 1, 9])]) })).toEqual({
      text: 'Space under each question or sub-part changes the worksheet, not what Margin finds.',
      action: 'Show the worksheet',
      view: 'worksheet',
    });
  });

  it('names the cover page setting when that is what changed', () => {
    const after = { ...ruleSet, defaults: { ...ruleSet.defaults, keepFrontMatter: false } };

    expect(switchNote('found', { ruleSet, ...views('q', [page(), page()]) }, { ruleSet: after, ...views('q', [page()]) })?.text).toBe(
      'Keep the cover page changes the worksheet, not what Margin finds.',
    );
  });

  it('offers the questions found when a change shows only there', () => {
    const after = { ...ruleSet, endMarker: { mode: 'none' as const } };

    expect(switchNote('worksheet', { ruleSet, ...views('q', [page()]) }, { ruleSet: after, ...views('q end', [page()]) })).toEqual({
      text: 'That change affects what Margin finds, not the worksheet.',
      action: 'Show questions found',
      view: 'found',
    });
  });

  it('says nothing when the change shows in the view on screen', () => {
    const after = { ...ruleSet, splitPolicy: { structured: true, mcq: false } };

    expect(switchNote('found', { ruleSet, ...views('q', [page()]) }, { ruleSet: after, ...views('q split', [page(), page()]) })).toBeNull();
    expect(switchNote('worksheet', { ruleSet, ...views('q', [page()]) }, { ruleSet: after, ...views('q', [page(), page()]) })).toBeNull();
    expect(switchNote('found', { ruleSet, ...views('q', [page()]) }, { ruleSet, ...views('q', [page()]) })).toBeNull();
  });
});

describe('the view a rule set change affects', () => {
  const ruleSet = questionNRuleSet;
  const showing = (found: string, worksheet: WorksheetPageLayout[]) => ({ ruleSet, found: foundBoxes(found), worksheet });

  it('is the questions found when what Margin finds changes', () => {
    expect(affectedView(showing('q', [page()]), showing('q end', [page(), page()]))).toBe('found');
  });

  it('is the worksheet when only the worksheet changes', () => {
    expect(affectedView(showing('q', [page(['1', 1, 2])]), showing('q', [page(['1', 1, 9])]))).toBe('worksheet');
  });

  it('is neither when nothing on screen changes', () => {
    expect(affectedView(showing('q', [page()]), showing('q', [page()]))).toBeNull();
  });
});

describe('the narrow screen bar under the settings', () => {
  const built = async (words = ['Question']) => {
    const ruleSet: RuleSet = { ...questionNRuleSet, questionLabel: { ...questionNRuleSet.questionLabel, words } };
    const options = { workingSpace: 'half' as const, keepFrontMatter: true };
    const { plan } = await buildWorksheet(await paper(), { ruleSet, options: { ...options, workingSpaceStyle: 'blank' }, edits: {} });
    return { plan, pages: worksheetPreview(plan, options, [612, 612]) };
  };

  it('counts the questions found, then the worksheet’s pages and working spaces', async () => {
    const { plan, pages } = await built();

    expect(previewSummary({ name: 'Midterm.pdf', broken: false, plan, pages, fixable: false })).toEqual({
      head: 'Finds 2 questions · 2 sub-parts',
      detail: 'Worksheet: 3 pages · 2 working spaces',
    });
  });

  it('names the paper when it finds no questions, and where to look', async () => {
    const { plan, pages } = await built(['Problem']);

    expect(previewSummary({ name: 'Tut 3.pdf', broken: false, plan, pages, fixable: true })).toEqual({
      head: 'No questions found in Tut 3.pdf',
      detail: 'See the preview for what Margin saw',
    });
    expect(previewSummary({ name: 'Tut 3.pdf', broken: false, plan, pages, fixable: false }).detail).toBe('Check the question labels');
  });

  it('asks for a fix, a paper or a moment when there is nothing to count', () => {
    expect(previewSummary({ name: 'Midterm.pdf', broken: true, plan: null, pages: [], fixable: false })).toEqual({
      head: 'Fix the rule set to update the preview',
      detail: '',
    });
    expect(previewSummary({ name: null, broken: false, plan: null, pages: [], fixable: false })).toEqual({
      head: 'No paper to preview',
      detail: 'Choose a PDF to see what this finds',
    });
    expect(previewSummary({ name: 'Midterm.pdf', broken: false, plan: null, pages: [], fixable: false })).toEqual({ head: 'Reading the paper…', detail: '' });
  });
});
