import { OPS, getDocument } from '../../src/pdf/pdfjs';
import { readPdfText, type PdfTextPage } from '../../src/pdf/readPdfText';

type Matrix = [number, number, number, number, number, number];
interface Rect { left: number; right: number; top: number; bottom: number }

/** m applied first, then ctm. */
const compose = ([a1, b1, c1, d1, e1, f1]: Matrix, [a2, b2, c2, d2, e2, f2]: Matrix): Matrix => [
  a1 * a2 + c1 * b2,
  b1 * a2 + d1 * b2,
  a1 * c2 + c1 * d2,
  b1 * c2 + d1 * d2,
  a1 * e2 + c1 * f2 + e1,
  b1 * e2 + d1 * f2 + f1,
];
const apply = ([a, b, c, d, e, f]: Matrix, x: number, y: number) => [a * x + c * y + e, b * x + d * y + f];

/**
 * Text a reader can actually see on each page of a Worksheet. Worksheets
 * place cropped Source PDF regions as form XObjects, whose BBox clips the
 * rest of the source page; pdf.js still reports clipped text, so this keeps
 * only items whose baseline lies inside the clip of the top-level form that
 * drew them (a band's hidden text can land inside a neighbouring band's clip).
 * Items are matched to text-showing operators in drawing order by their text,
 * which holds for pdf-lib fixtures (one run per line).
 */
export async function readVisibleText(bytes: Uint8Array): Promise<PdfTextPage[]> {
  const pages = await readPdfText(bytes);
  const task = getDocument({ data: bytes.slice() });
  const doc = await task.promise;
  try {
    for (const page of pages) {
      // pdf.js adds whitespace-only items between runs on one line; no run drew them.
      page.items = page.items.filter((item) => item.text.trim() !== '');
      const runs = textRuns(await (await doc.getPage(page.pageNumber)).getOperatorList(), page.height);
      // pdf.js leaves out some runs (such as those placed off the page), so match items to runs by text.
      let next = 0;
      const clips = page.items.map((item) => {
        while (next < runs.length && runs[next].text.trim() !== item.text.trim()) next++;
        if (next === runs.length) throw new Error(`Page ${page.pageNumber}: no text run drew "${item.text}"`);
        return runs[next++].clip;
      });
      page.items = page.items.filter((item, i) => {
        const r = clips[i];
        return !!r && item.x >= r.left - 0.5 && item.x <= r.right + 0.5 && item.y >= r.top - 0.5 && item.y <= r.bottom + 0.5;
      });
    }
    return pages;
  } finally {
    await task.destroy();
  }
}

const TEXT_OPS = new Set<number>([OPS.showText, OPS.showSpacedText, OPS.nextLineShowText, OPS.nextLineSetSpacingShowText]);

/** Each text-showing operator on a page, with the clip of the top-level form that holds it (if any). */
function textRuns(ops: { fnArray: number[]; argsArray: unknown[] }, pageHeight: number): { text: string; clip: Rect | null }[] {
  const runs: { text: string; clip: Rect | null }[] = [];
  let clip: Rect | null = null;
  const stack: Matrix[] = [];
  let ctm: Matrix = [1, 0, 0, 1, 0, 0];
  let depth = 0;
  ops.fnArray.forEach((fn, i) => {
    const args = ops.argsArray[i] as unknown[];
    if (fn === OPS.save) stack.push(ctm);
    else if (fn === OPS.restore) ctm = stack.pop() ?? ctm;
    else if (fn === OPS.transform) ctm = compose(ctm, args as Matrix);
    else if (fn === OPS.paintFormXObjectBegin) {
      stack.push(ctm);
      ctm = compose(ctm, Object.values(args[0] as object) as Matrix);
      if (depth++ === 0) {
        const [x0, y0, x1, y1] = Object.values(args[1] as object) as number[];
        const corners = [apply(ctm, x0, y0), apply(ctm, x1, y1)];
        const xs = corners.map((p) => p[0]);
        const ys = corners.map((p) => p[1]);
        clip = {
          left: Math.min(...xs),
          right: Math.max(...xs),
          top: pageHeight - Math.max(...ys),
          bottom: pageHeight - Math.min(...ys),
        };
      }
    } else if (TEXT_OPS.has(fn)) {
      const glyphs = args.at(-1) as ({ unicode?: string } | number | null)[];
      runs.push({ text: glyphs.map((g) => (g && typeof g === 'object' ? (g.unicode ?? '') : '')).join(''), clip: depth > 0 ? clip : null });
    } else if (fn === OPS.paintFormXObjectEnd) {
      if (--depth === 0) clip = null;
      ctm = stack.pop() ?? ctm;
    }
  });
  return runs;
}
