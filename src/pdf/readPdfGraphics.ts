import { OPS, VerbosityLevel, getDocument, type PageViewport } from './pdfjs';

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

const compose = (n: Matrix, m: ArrayLike<number>): Matrix => [
  n[0] * m[0] + n[2] * m[1],
  n[1] * m[0] + n[3] * m[1],
  n[0] * m[2] + n[2] * m[3],
  n[1] * m[2] + n[3] * m[3],
  n[0] * m[4] + n[2] * m[5] + n[4],
  n[1] * m[4] + n[3] * m[5] + n[5],
];

const round = (n: number) => Math.round(n * 100) / 100;

export async function readPdfGraphics(bytes: Uint8Array): Promise<PdfGraphicsPage[]> {
  const task = getDocument({ data: bytes.slice(), verbosity: VerbosityLevel.ERRORS });
  const doc = await task.promise;
  try {
    const result: PdfGraphicsPage[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const { fnArray, argsArray } = await page.getOperatorList();
      const tracker = new GraphicsTracker(page.getViewport({ scale: 1 }));
      fnArray.forEach((fn, i) => tracker.apply(fn, argsArray[i] as unknown[]));
      result.push({ pageNumber: n, graphics: tracker.graphics });
    }
    return result;
  } finally {
    await task.destroy();
  }
}

type Box = ArrayLike<number>;
const UNIT_SQUARE: Box = [0, 0, 1, 1];

class GraphicsTracker {
  readonly graphics: PdfGraphic[] = [];
  readonly #viewport: PageViewport;
  readonly #stack: Matrix[] = [];
  #ctm: Matrix = [1, 0, 0, 1, 0, 0];

  constructor(viewport: PageViewport) {
    this.#viewport = viewport;
  }

  apply(fn: number, args: unknown[]) {
    if (fn === OPS.save) this.#stack.push(this.#ctm);
    else if (fn === OPS.restore || fn === OPS.paintFormXObjectEnd) this.#ctm = this.#stack.pop() ?? this.#ctm;
    else if (fn === OPS.transform) this.#ctm = compose(this.#ctm, args as unknown as ArrayLike<number>);
    else if (fn === OPS.paintFormXObjectBegin) this.#beginForm(args[0] as ArrayLike<number> | null);
    else if (IMAGE_OPS.has(fn)) this.#add('image', UNIT_SQUARE);
    else if (fn === OPS.constructPath) this.#addPath(args as [number, unknown, Box | null]);
  }

  #beginForm(matrix: ArrayLike<number> | null) {
    this.#stack.push(this.#ctm);
    if (matrix) this.#ctm = compose(this.#ctm, matrix);
  }

  #addPath([op, , minMax]: [number, unknown, Box | null]) {
    if (op !== OPS.endPath && minMax) this.#add('path', minMax);
  }

  #add(kind: PdfGraphic['kind'], box: Box) {
    const [x0, y0, x1, y1] = [box[0], box[1], box[2], box[3]];
    const ctm = this.#ctm;
    const corners = [
      [x0, y0],
      [x1, y0],
      [x0, y1],
      [x1, y1],
    ].map(([x, y]) => this.#viewport.convertToViewportPoint(x * ctm[0] + y * ctm[2] + ctm[4], x * ctm[1] + y * ctm[3] + ctm[5]));
    const xs = corners.map((p) => p[0]);
    const ys = corners.map((p) => p[1]);
    const g = { kind, left: round(Math.min(...xs)), right: round(Math.max(...xs)), top: round(Math.min(...ys)), bottom: round(Math.max(...ys)) };
    if ([g.left, g.right, g.top, g.bottom].every(Number.isFinite)) this.graphics.push(g);
  }
}
