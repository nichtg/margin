import { describe, expect, it } from 'vitest';
import { buildWorksheet } from '../../src/engine';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { questionNRuleSet, defaultOptions } from '../support/ruleSets';

describe('buildWorksheet', () => {
  it('reports a Source PDF without any Question Labels as having no Questions, and builds no Worksheet', async () => {
    const source = await makeSourcePdf({ pages: [{ lines: [{ text: 'Lecture notes, week 3', x: 72, y: 100 }] }] });

    const { plan, worksheetPdf } = await buildWorksheet(source, { ruleSet: questionNRuleSet, options: defaultOptions, edits: {} });

    expect(plan.status).toBe('no-questions');
    expect(plan.questions).toEqual([]);
    expect(worksheetPdf).toBeNull();
  });

  it('leaves the caller\'s Source PDF bytes untouched', async () => {
    const source = await makeSourcePdf({ pages: [{ lines: [{ text: 'Q1', x: 72, y: 100 }] }] });
    const before = source.slice();

    await buildWorksheet(source, { ruleSet: questionNRuleSet, options: defaultOptions, edits: {} });

    expect(source).toEqual(before);
  });

  it('reports a file that is not a PDF as invalid', async () => {
    const notPdf = new TextEncoder().encode('hello, not a pdf');

    const { plan, worksheetPdf } = await buildWorksheet(notPdf, { ruleSet: questionNRuleSet, options: defaultOptions, edits: {} });

    expect(plan.status).toBe('invalid');
    expect(worksheetPdf).toBeNull();
  });
});
