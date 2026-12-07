import { getDocument, type PDFPageProxy } from './pdfjs';

export interface PdfTextItem {
  text: string;
  x: number;
  y: number;
  width: number;
  size: number;
  fontId: string;
}

export interface PdfTextPage {
  pageNumber: number;
  width: number;
  height: number;
  items: PdfTextItem[];
}

const round = (n: number) => Math.round(n * 100) / 100;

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
