import { describe, expect, it } from 'vitest';
import { PDFDocument } from '@cantoo/pdf-lib';
import { buildWorksheet, editQuestion, markQuestion, markSubPart, nextQuestionId, renameQuestion, type EditorEdits, type Plan } from '../../src/engine';
import { readVisibleText } from '../support/visibleText';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const options = { ...defaultOptions, workingSpace: 'page' as const, keepFrontMatter: false };

const scanPage = { images: [{ x: 0, y: 0, width: 595, height: 842 }] };
const scan = () => makeSourcePdf({ pages: [scanPage, scanPage] });

const pagesOf = async (pdf: Uint8Array | null) => (await readVisibleText(pdf!)).map((p) => p.items.map((i) => i.text));

const pageCount = async (pdf: Uint8Array | null) => (await PDFDocument.load(pdf!)).getPageCount();

const build = async (source: () => Promise<Uint8Array>, edits: EditorEdits, previousPlan?: Plan) =>
  buildWorksheet(await source(), { ruleSet: questionNRuleSet, options, edits, previousPlan });

describe('marking Questions by hand on a scanned paper', () => {
  it('builds a Worksheet from the hand-marked Questions alone, through the previous-plan path', async () => {
    const { plan: scanned, worksheetPdf: none } = await build(scan, {});
    expect(scanned.status).toBe('unreadable');
    expect(none).toBeNull();

    const edits: EditorEdits = {
      added: [
        { id: 'e1', name: { number: '1', labelText: 'Question 1' }, start: { page: 1, top: 100 }, end: { page: 1, top: 400 }, byHand: true },
        { id: 'e2', name: { number: '2', labelText: 'Question 2' }, start: { page: 1, top: 600 }, end: { page: 2, top: 200 }, byHand: true },
      ],
    };
    const { plan, worksheetPdf } = await build(scan, edits, scanned);

    expect(plan.status).toBe('unreadable');
    expect(plan.questions.map((q) => q.regions.map((r) => [r.page, r.top]))).toEqual([[[1, 100]], [[1, 600], [2, 0]]]);
    expect(await pageCount(worksheetPdf)).toBe(2);
  });
});

const notes = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Tutorial 4: Graphs', x: 72, y: 100 },
          { text: '1. Draw a graph with five vertices.', x: 72, y: 200 },
          { text: '2. Colour it with three colours.', x: 72, y: 400 },
        ],
      },
    ],
  });

describe('marking Questions by hand on a paper with no Questions found', () => {
  it('runs each marked Question to the next mark, numbered in page order', async () => {
    const { plan: found } = await build(notes, {});
    expect(found.status).toBe('no-questions');

    const first = markQuestion(found, {}, { page: 1, top: 385 }, 'e1');
    const { plan: marked } = await build(notes, first, found);
    const edits = markQuestion(marked, first, { page: 1, top: 185 }, nextQuestionId(first));
    const { plan, worksheetPdf } = await build(notes, edits, marked);

    expect(plan.status).toBe('no-questions');
    expect(plan.questions.map((q) => [q.labelText, q.number, q.byHand])).toEqual([
      ['Question 1', '1', true],
      ['Question 2', '2', true],
    ]);
    expect(await pagesOf(worksheetPdf)).toEqual([['1. Draw a graph with five vertices.'], ['2. Colour it with three colours.']]);
    expect(plan.frontMatter?.regions.map((r) => r.page)).toEqual([1]);
  });

  it('keeps a name the student gives a marked Question, and numbers it again once the name is cleared', async () => {
    const { plan: found } = await build(notes, {});
    const one = markQuestion(found, {}, { page: 1, top: 185 }, 'e1');
    const { plan: marked } = await build(notes, one, found);
    const two = markQuestion(marked, one, { page: 1, top: 385 }, 'e2');

    const renamed = renameQuestion(two, 'e1', ' Q7a ');
    const { plan } = await build(notes, renamed, found);
    expect(plan.questions.map((q) => [q.labelText, q.number])).toEqual([
      ['Q7a', '7A'],
      ['Question 2', '2'],
    ]);

    const { plan: cleared } = await build(notes, renameQuestion(renamed, 'e1', ''), found);
    expect(cleared.questions.map((q) => q.labelText)).toEqual(['Question 1', 'Question 2']);
    expect(renameQuestion(two, 'd1', 'Question 9')).toBe(two);
  });
});

describe('marking Sub-parts by hand', () => {
  it('puts Working Space before each Sub-part the student marks in a Question marked by hand', async () => {
    const { plan: found } = await build(notes, {});
    const one = markQuestion(found, {}, { page: 1, top: 185 }, 'e1');
    const { plan: marked } = await build(notes, one, found);

    const edits = markSubPart(marked, one, 'e1', { page: 1, top: 385 });
    const { plan, worksheetPdf } = await build(notes, edits, found);

    expect(plan.questions).toHaveLength(1);
    expect(plan.questions[0].kind).toBe('structured');
    expect(plan.questions[0].subParts.map((s) => [s.label, s.split])).toEqual([
      ['(a)', false],
      ['(b)', true],
    ]);
    expect(await pagesOf(worksheetPdf)).toEqual([['1. Draw a graph with five vertices.'], ['2. Colour it with three colours.']]);

    const merged = editQuestion(plan, edits, 'e1', { subPartSplits: { 1: false } });
    expect(await pagesOf((await build(notes, merged, found)).worksheetPdf)).toEqual([
      ['1. Draw a graph with five vertices.', '2. Colour it with three colours.'],
    ]);
  });

  it('ignores a Sub-part marked outside the Question, or in a Question Margin found', async () => {
    const { plan: found } = await build(notes, {});
    const one = markQuestion(found, {}, { page: 1, top: 385 }, 'e1');
    const { plan: marked } = await build(notes, one, found);

    expect(markSubPart(marked, one, 'e1', { page: 1, top: 200 })).toBe(one);
    expect(markSubPart(marked, one, 'd1', { page: 1, top: 400 })).toBe(one);
  });

  it('hands the Sub-parts below a new mark to the Question marked there', async () => {
    const { plan: found } = await build(notes, {});
    const one = markQuestion(found, {}, { page: 1, top: 95 }, 'e1');
    const { plan: marked } = await build(notes, one, found);
    const parts = markSubPart(marked, markSubPart(marked, one, 'e1', { page: 1, top: 185 }), 'e1', { page: 1, top: 385 });
    const { plan: withParts } = await build(notes, parts, found);

    const { plan } = await build(notes, markQuestion(withParts, parts, { page: 1, top: 300 }, 'e2'), found);

    expect(plan.questions.map((q) => q.subParts.map((s) => s.label))).toEqual([['(a)', '(b)'], ['(a)', '(b)']]);
    expect(plan.questions.map((q) => q.subParts.map((s) => s.top))).toEqual([[95, 185], [300, 385]]);
  });
});

const tutorial = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: '(a) Trace the loop.', x: 90, y: 130 },
          { text: '(b) Count the passes.', x: 90, y: 200 },
          { text: '(c) Rewrite it with while.', x: 90, y: 300 },
          { text: '(d) Rewrite it with do-while.', x: 90, y: 370 },
          { text: 'Question 2', x: 72, y: 500 },
          { text: 'Explain break.', x: 72, y: 530 },
        ],
      },
    ],
  });

describe('marking a Question start on a paper whose Questions Margin found', () => {
  it('cuts the Question it lands in, keeping the found Questions, their names and the Sub-parts on each side', async () => {
    const { plan: found } = await build(tutorial, {});
    expect(found.status).toBe('ok');
    expect(found.questions.map((q) => q.subParts.length)).toEqual([4, 0]);

    const edits = markQuestion(found, {}, { page: 1, top: 285 }, 'e1');
    const { plan } = await build(tutorial, edits, found);

    expect(plan.status).toBe('ok');
    expect(plan.questions.map((q) => [q.labelText, q.number])).toEqual([
      ['Question 1', '1'],
      ['Question 1 (split)', '1'],
      ['Question 2', '2'],
    ]);
    expect(plan.questions.map((q) => q.subParts.map((s) => s.label))).toEqual([['(a)', '(b)'], ['(c)', '(d)'], []]);
  });

  it('marks a start before the first Question found as a Question marked by hand, numbered among the marks alone', async () => {
    const { plan: found } = await build(tutorial, {});
    const edits = markQuestion(found, {}, { page: 1, top: 40 }, 'e1');
    const { plan } = await build(tutorial, edits, found);

    expect(plan.questions.map((q) => [q.labelText, q.byHand ?? false])).toEqual([
      ['Question 1', true],
      ['Question 1', false],
      ['Question 2', false],
    ]);
  });
});
