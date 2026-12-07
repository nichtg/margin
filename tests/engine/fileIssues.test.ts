import { describe, expect, it } from 'vitest';
import { buildWorksheet } from '../../src/engine';
import { readVisibleText } from '../support/visibleText';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { ownerPasswordOnly, passwordProtect, truncate } from '../fixtures/fileIssues';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const build = (bytes: Uint8Array) => buildWorksheet(bytes, { ruleSet: questionNRuleSet, options: defaultOptions, edits: {} });
const readable = () =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Explain why the sky is blue.', x: 72, y: 130 },
        ],
      },
    ],
  });

describe('files with issues', () => {
  it('reports a password-protected PDF as invalid, saying it is password-protected', async () => {
    const { plan, worksheetPdf } = await build(await passwordProtect(await readable()));

    expect(plan.status).toBe('invalid');
    expect(plan.message).toMatch(/password/i);
    expect(plan.invalidReason).toBe('password');
    expect(worksheetPdf).toBeNull();
  });

  it('builds a correct Worksheet from a PDF that opens without a password but restricts editing', async () => {
    const { plan, worksheetPdf } = await build(await ownerPasswordOnly(await readable()));

    expect(plan.status).toBe('ok');
    expect(plan.questions.map((q) => q.number)).toEqual(['1']);
    const text = (await readVisibleText(worksheetPdf!)).flatMap((p) => p.items.map((i) => i.text));
    expect(text).toEqual(['Question 1', 'Explain why the sky is blue.']);
  });

  it('reports a file that is not a PDF as invalid, saying it is not a PDF', async () => {
    const { plan, worksheetPdf } = await build(new TextEncoder().encode('Week 3 notes, saved as plain text'));

    expect(plan.status).toBe('invalid');
    expect(plan.message).toMatch(/isn.t a PDF/i);
    expect(plan.invalidReason).toBe('not-pdf');
    expect(worksheetPdf).toBeNull();
  });

  it('reports a PDF cut short as invalid, saying it is damaged', async () => {
    const { plan, worksheetPdf } = await build(truncate(await readable()));

    expect(plan.status).toBe('invalid');
    expect(plan.message).toMatch(/damaged/i);
    expect(plan.invalidReason).toBe('damaged');
    expect(worksheetPdf).toBeNull();
  });

  it('reports a PDF whose bytes are scrambled as invalid, saying it is damaged', async () => {
    const bytes = await readable();
    for (let i = 20; i < bytes.length; i++) bytes[i] = (i * 7919) % 256;

    const { plan, worksheetPdf } = await build(bytes);

    expect(plan.status).toBe('invalid');
    expect(plan.message).toMatch(/damaged/i);
    expect(plan.invalidReason).toBe('damaged');
    expect(worksheetPdf).toBeNull();
  });

  it('reports an image-only scan as an Unreadable PDF', async () => {
    const scanPage = { images: [{ x: 0, y: 0, width: 595, height: 842 }] };
    const scan = await makeSourcePdf({ pages: [scanPage, scanPage, scanPage] });

    const { plan, worksheetPdf } = await build(scan);

    expect(plan.status).toBe('unreadable');
    expect(plan.pageCount).toBe(3);
    expect(plan.message).toMatch(/no text.*scan/i);
    expect(worksheetPdf).toBeNull();
  });

  it('reads a file whose pages are mostly pasted images under short typed labels', async () => {
    const screenshot = { x: 72, y: 130, width: 450, height: 600 };
    const source = await makeSourcePdf({
      pages: [
        { lines: [{ text: 'Question 1', x: 72, y: 100 }], images: [screenshot] },
        { lines: [{ text: 'Question 2', x: 72, y: 100 }], images: [screenshot] },
        { images: [{ x: 72, y: 72, width: 450, height: 700 }] },
        { lines: [{ text: 'Question 3', x: 72, y: 100 }], images: [screenshot] },
      ],
    });

    const { plan, worksheetPdf } = await build(source);

    expect(plan.status).toBe('ok');
    expect(plan.questions.map((q) => q.number)).toEqual(['1', '2', '3']);
    expect(worksheetPdf).not.toBeNull();
  });

  it('tells the student to check their Rule Set when a readable file has no Questions', async () => {
    const notes = await makeSourcePdf({
      pages: [{ lines: [{ text: 'Tutorial 4: Graphs', x: 72, y: 100 }, { text: '1. Draw a graph with five vertices.', x: 72, y: 130 }] }],
    });

    const { plan, worksheetPdf } = await build(notes);

    expect(plan.status).toBe('no-questions');
    expect(plan.message).toBe('No questions found — check your rule set');
    expect(worksheetPdf).toBeNull();
  });

  describe('two-column warning', () => {
    const column = (x: number, label?: string) =>
      Array.from({ length: 12 }, (_, i) => ({ text: i === 0 && label ? label : `Some sentence in this column, line ${i + 1}.`, x, y: 120 + i * 18, size: 10 }));

    it('flags a file with a page laid out in two columns, and still builds its Worksheet', async () => {
      const source = await makeSourcePdf({
        pages: [
          { lines: column(72, 'Question 1') },
          { lines: [...column(50, 'Question 2'), ...column(310, 'Question 3')] },
        ],
      });

      const { plan, worksheetPdf } = await build(source);

      expect(plan.status).toBe('ok');
      expect(plan.warnings).toEqual([
        { kind: 'two-column', pages: [2], message: 'This file may be laid out in two columns (page 2), so its worksheet may be wrong.' },
      ]);
      expect(worksheetPdf).not.toBeNull();
    });

    it('does not flag single-column pages with indented lines and right-hand marks', async () => {
      const lines = Array.from({ length: 12 }, (_, i) => [
        { text: `(${'abcdefghijkl'[i]}) Part of the question, line ${i + 1}.`, x: i % 3 === 0 ? 72 : 90, y: 120 + i * 18, size: 10 },
        { text: `[${i + 2} marks]`, x: 480, y: 120 + i * 18, size: 10 },
      ]).flat();
      const source = await makeSourcePdf({ pages: [{ lines: [{ text: 'Question 1', x: 72, y: 100 }, ...lines] }] });

      const { plan } = await build(source);

      expect(plan.status).toBe('ok');
      expect(plan.warnings).toEqual([]);
    });
  });
});
