import { getDocument, type PDFPageProxy } from './pdfjs';

// One text item as pdf.js reports it, in top-left page coordinates (points).
export interface PdfTextItem {
  text: string;
  x: number;
  // Distance from the top of the page to the item's baseline.
  y: number;
  // Width of the item's text run, in points.
  width: number;
  // Font size in points.
  size: number;
  // pdf.js's internal font id for the item (equal ids mean the same font).
  fontId: string;
}

export interface PdfTextPage {
  pageNumber: number;
  width: number;
  height: number;
  items: PdfTextItem[];
}

const round = (n: number) => Math.round(n * 100) / 100;

// Read every text item and its position from a PDF, page by page.
// The bytes are copied first because pdf.js detaches the buffer it is given.
export async function readPdfText(bytes: Uint8Array): Promise<PdfTextPage[]> {
  const task = getDocument({ data: bytes.slice() });
  const doc = await task.promise;
  try {
    const pages: PdfTextPage[] = [];
    for (let n = 1; n <= doc.numPages; n++) pages.push(await readPage(await doc.getPage(n)));
    return pages;
  } finally {
    await task.destroy();
  }
}

async function readPage(page: PDFPageProxy): Promise<PdfTextPage> {
  const { width, height } = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const items: PdfTextItem[] = [];
  for (const item of content.items) {
    if (!('str' in item) || item.str === '') continue;
    // (e, f) is the baseline origin, y up from the bottom; the length of (c, d) is the font size.
    const [, , c, d, e, f] = item.transform as number[];
    items.push({
      text: item.str,
      x: round(e),
      y: round(height - f),
      width: round(item.width),
      size: round(Math.hypot(c, d)),
      fontId: item.fontName,
    });
  }
  return { pageNumber: page.pageNumber, width: round(width), height: round(height), items };
}
