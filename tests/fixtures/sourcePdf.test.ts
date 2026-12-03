import { describe, expect, it } from 'vitest';
import { makeSourcePdf } from './sourcePdf';
import { readPdfText } from '../../src/pdf/readPdfText';
import { countImagesPerPage } from '../support/pdfImages';

describe('synthetic Source PDF fixture generator', () => {
  it('places text lines at chosen positions that pdf.js reads back', async () => {
    const bytes = await makeSourcePdf({
      pages: [
        {
          lines: [
            { text: 'Question 1', x: 72, y: 100, font: 'Helvetica-Bold', size: 14 },
            { text: 'Prove that the sum converges.', x: 90, y: 130 },
          ],
        },
      ],
    });

    const pages = await readPdfText(bytes);

    expect(pages).toHaveLength(1);
    const [label, body] = pages[0].items;
    expect(label).toMatchObject({ text: 'Question 1', x: 72, y: 100, size: 14 });
    expect(body).toMatchObject({ text: 'Prove that the sum converges.', x: 90, y: 130, size: 11 });
  });
});

describe('fixture generator: multi-page layouts', () => {
  it('spans several pages and repeats the header and footer on every page', async () => {
    const bytes = await makeSourcePdf({
      header: { lines: [{ text: 'CS1234 Tutorial 3', x: 72, y: 40 }] },
      footer: { lines: [{ text: 'Page {page} of {pages}', x: 260, y: 810, size: 9 }] },
      pages: [
        { lines: [{ text: 'Discussion 1', x: 72, y: 120, font: 'Helvetica-Bold' }] },
        { lines: [{ text: 'Discussion 2', x: 72, y: 120, font: 'Helvetica-Bold' }] },
        { lines: [{ text: 'Discussion 3', x: 72, y: 120, font: 'Helvetica-Bold' }] },
      ],
    });

    const pages = await readPdfText(bytes);

    expect(pages.map((p) => p.items.map((i) => i.text))).toEqual([
      ['CS1234 Tutorial 3', 'Discussion 1', 'Page 1 of 3'],
      ['CS1234 Tutorial 3', 'Discussion 2', 'Page 2 of 3'],
      ['CS1234 Tutorial 3', 'Discussion 3', 'Page 3 of 3'],
    ]);
    expect(pages[2].items[2]).toMatchObject({ x: 260, y: 810, size: 9 });
  });

  it('uses a different font for bold lines than for regular lines', async () => {
    const bytes = await makeSourcePdf({
      pages: [
        {
          lines: [
            { text: 'Q1:', x: 72, y: 100, font: 'Helvetica-Bold' },
            { text: 'Body', x: 72, y: 120 },
            { text: 'More body', x: 72, y: 140 },
          ],
        },
      ],
    });

    const [label, body, more] = (await readPdfText(bytes))[0].items;

    expect(label.fontId).not.toBe(body.fontId);
    expect(more.fontId).toBe(body.fontId);
  });

  it('embeds images where asked', async () => {
    const bytes = await makeSourcePdf({
      pages: [
        { images: [{ x: 72, y: 100, width: 200, height: 80 }] },
        { lines: [{ text: 'Q7A)', x: 72, y: 100 }], images: [
          { x: 72, y: 120, width: 300, height: 200 },
          { x: 72, y: 340, width: 300, height: 200 },
        ] },
      ],
    });

    expect(await countImagesPerPage(bytes)).toEqual([1, 2]);
  });
});
