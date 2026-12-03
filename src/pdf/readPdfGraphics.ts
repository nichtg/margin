import { OPS, VerbosityLevel, getDocument } from './pdfjs';

/** The bounding box of something painted on a page, in top-left page coordinates (points). */
export interface PdfGraphic {
  kind: 'image' | 'path';
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface PdfGraphicsPage {
  pageNumber: number;
  graphics: PdfGraphic[];
}

type Matrix = [number, number, number, number, number, number];

const IMAGE_OPS = new Set<number>([
  OPS.paintImageXObject,
  OPS.paintInlineImageXObject,
  OPS.paintImageMaskXObject,
  OPS.paintSolidColorImageMask,
  OPS.paintImageXObjectRepeat,
  OPS.paintImageMaskXObjectRepeat,
  OPS.paintInlineImageXObjectGroup,
  OPS.paintImageMaskXObjectGroup,
]);

/** m applied first, then n. */
const compose = (n: Matrix, m: ArrayLike<number>): Matrix => [
  n[0] * m[0] + n[2] * m[1],
  n[1] * m[0] + n[3] * m[1],
  n[0] * m[2] + n[2] * m[3],
  n[1] * m[2] + n[3] * m[3],
  n[0] * m[4] + n[2] * m[5] + n[4],
  n[1] * m[4] + n[3] * m[5] + n[5],
];

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Read where images and vector paths (rules, boxes, drawings) are painted on
 * each page. Clipping paths are not painted and are left out.
 */
export async function readPdfGraphics(bytes: Uint8Array): Promise<PdfGraphicsPage[]> {
  // Standard fonts are not needed to find graphics; skip the warning about them.
  const task = getDocument({ data: bytes.slice(), verbosity: VerbosityLevel.ERRORS });
  const doc = await task.promise;
  try {
    const result: PdfGraphicsPage[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale: 1 });
      const { fnArray, argsArray } = await page.getOperatorList();
      const graphics: PdfGraphic[] = [];
      const stack: Matrix[] = [];
      let ctm: Matrix = [1, 0, 0, 1, 0, 0];

      const box = (kind: PdfGraphic['kind'], x0: number, y0: number, x1: number, y1: number) => {
        const corners = [
          [x0, y0],
          [x1, y0],
          [x0, y1],
          [x1, y1],
        ].map(([x, y]) => viewport.convertToViewportPoint(x * ctm[0] + y * ctm[2] + ctm[4], x * ctm[1] + y * ctm[3] + ctm[5]));
        const xs = corners.map((p) => p[0]);
        const ys = corners.map((p) => p[1]);
        const g = { kind, left: round(Math.min(...xs)), right: round(Math.max(...xs)), top: round(Math.min(...ys)), bottom: round(Math.max(...ys)) };
        if ([g.left, g.right, g.top, g.bottom].every(Number.isFinite)) graphics.push(g);
      };

      for (let i = 0; i < fnArray.length; i++) {
        const fn = fnArray[i];
        const args = argsArray[i] as unknown[];
        if (fn === OPS.save) stack.push(ctm);
        else if (fn === OPS.restore) ctm = stack.pop() ?? ctm;
        else if (fn === OPS.transform) ctm = compose(ctm, args as unknown as ArrayLike<number>);
        else if (fn === OPS.paintFormXObjectBegin) {
          stack.push(ctm);
          if (args[0]) ctm = compose(ctm, args[0] as ArrayLike<number>);
        } else if (fn === OPS.paintFormXObjectEnd) ctm = stack.pop() ?? ctm;
        else if (IMAGE_OPS.has(fn)) box('image', 0, 0, 1, 1);
        else if (fn === OPS.constructPath) {
          const [op, , minMax] = args as [number, unknown, ArrayLike<number> | null];
          if (op === OPS.endPath || !minMax) continue;
          box('path', minMax[0], minMax[1], minMax[2], minMax[3]);
        }
      }
      result.push({ pageNumber: n, graphics });
    }
    return result;
  } finally {
    await task.destroy();
  }
}
