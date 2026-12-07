import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { runBatch, zipWorksheets } from '../../src/batch';
import { buildWorksheet } from '../../src/engine';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { passwordProtect } from '../fixtures/fileIssues';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const source = (name: string, bytes: Uint8Array) => ({
  name,
  size: bytes.length,
  arrayBuffer: async () => bytes.slice().buffer,
});

describe('a Batch with files that have issues', () => {
  it('builds the good files, says why each file with an issue has no Worksheet, and zips only the Worksheets', async () => {
    const paper = await makeSourcePdf({ pages: [{ lines: [{ text: 'Question 1', x: 72, y: 100 }, { text: 'Prove it.', x: 72, y: 130 }] }] });
    const scanPage = { images: [{ x: 0, y: 0, width: 595, height: 842 }] };

    const items = await runBatch(
      [
        source('notes.txt', new TextEncoder().encode('just some notes')),
        source('scan.pdf', await makeSourcePdf({ pages: [scanPage, scanPage] })),
        source('locked.pdf', await passwordProtect(paper)),
        source('paper.pdf', paper),
      ],
      (bytes) => buildWorksheet(bytes, { ruleSet: questionNRuleSet, options: defaultOptions, edits: {} }),
    );

    expect(items.map((i) => [i.name, i.plan?.status, i.worksheetPdf !== null])).toEqual([
      ['notes.txt', 'invalid', false],
      ['scan.pdf', 'unreadable', false],
      ['locked.pdf', 'invalid', false],
      ['paper.pdf', 'ok', true],
    ]);
    expect(items.every((i) => i.plan?.status === 'ok' || i.plan?.message)).toBe(true);

    const zip = await JSZip.loadAsync((await zipWorksheets(items, new Date(2026, 0, 1))).bytes);
    expect(Object.keys(zip.files)).toEqual(['paper.pdf']);
  });
});
