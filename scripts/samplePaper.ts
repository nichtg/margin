import { PDFDocument } from '@cantoo/pdf-lib';
import { makeSourcePdf, type FixtureLine } from '../tests/fixtures/sourcePdf';

const SIZE = 11;
const line = (text: string, y: number, x = 72): FixtureLine => ({ text, x, y, size: SIZE, font: 'Times-Roman' });
const label = (text: string, y: number): FixtureLine => ({ text, x: 56, y, size: SIZE, font: 'Times-Bold' });
const part = (marker: string, text: string, y: number) => [line(marker, y, 72), line(text, y, 96)];

const page1: FixtureLine[] = [
  { text: 'Instructions: answer all questions. Write in the space provided.', x: 56, y: 110, size: SIZE, font: 'Times-Italic' },
  label('Question 1', 150),
  line('A queue is built from two stacks, an inbox and an outbox.', 168, 56),
  ...part('(a)', 'Describe how enqueue and dequeue use the two stacks.', 190),
  ...part('(b)', 'Show that any sequence of n operations takes O(n) time', 212),
  line('in total.', 228, 96),
  label('Question 2', 268),
  line('Prove that a tree with n vertices has exactly n - 1 edges.', 286, 56),
  line('State clearly which form of induction you use.', 302, 56),
  label('Question 3', 342),
  line('A hash table uses linear probing and holds m slots.', 360, 56),
  ...part('(a)', 'Insert the keys 12, 22 and 32 into a table with m = 10.', 382),
  ...part('(b)', 'Explain why deleting a key cannot simply empty its slot.', 404),
  ...part('(c)', 'Suggest a load factor above which the table should grow,', 426),
  line('and justify your choice.', 442, 96),
];

const page2: FixtureLine[] = [
  label('Question 4', 110),
  line('Consider Dijkstra’s algorithm on a graph with V vertices and E edges.', 128, 56),
  ...part('(a)', 'Give its running time with a binary heap.', 150),
  ...part('(b)', 'Draw a small graph with a negative edge on which it fails.', 172),
  label('Question 5', 212),
  line('Write a function that returns the k-th smallest element of an', 230, 56),
  line('unsorted array in expected O(n) time, and explain why it works.', 246, 56),
  { text: 'End of paper', x: 262, y: 300, size: SIZE, font: 'Times-Bold' },
];

const FIXED_DATE = new Date(Date.UTC(2026, 0, 1));

export async function makeSamplePaper(): Promise<Uint8Array> {
  const made = await makeSourcePdf({
    pages: [{ lines: page1 }, { lines: page2 }],
    header: {
      lines: [
        { text: 'CS0000 Sample examination', x: 56, y: 48, size: 9, font: 'Times-Roman' },
        { text: 'Semester 1', x: 492, y: 48, size: 9, font: 'Times-Roman' },
      ],
    },
    footer: { lines: [{ text: 'Page {page} of {pages}', x: 270, y: 806, size: 9, font: 'Times-Roman' }] },
  });
  const doc = await PDFDocument.load(made);
  doc.setTitle('Sample paper');
  doc.setProducer('Margin');
  doc.setCreator('Margin');
  doc.setCreationDate(FIXED_DATE);
  doc.setModificationDate(FIXED_DATE);
  return doc.save({ updateFieldAppearances: false });
}

export function samplePaperModule(bytes: Uint8Array): string {
  const base64 = Buffer.from(bytes).toString('base64');
  return `export const SAMPLE_PAPER_BASE64 =\n  '${base64}';\n`;
}
