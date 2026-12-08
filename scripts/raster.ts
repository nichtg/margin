import type { RgbImage } from './png.ts';

export type Point = [number, number];
export type Contour = Point[];
export type Rgb = [number, number, number];

const SUBSCANLINES = 5;
const CHANNELS = 3;

interface Crossing {
  x: number;
  winding: number;
}

export function hex(colour: string): Rgb {
  const n = Number.parseInt(colour.slice(1), 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

export function rectangle(left: number, top: number, width: number, height: number): Contour {
  return [
    [left, top],
    [left + width, top],
    [left + width, top + height],
    [left, top + height],
  ];
}

const ARC_HANDLE = 0.5523;
const ARC_STEPS = 4;

export function bezier([p0, p1, p2, p3]: Point[], t: number): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function roundedRectangle({ left, top, width, height }: Box, [topLeft, topRight, bottomRight, bottomLeft]: number[]): Contour {
  const right = left + width;
  const bottom = top + height;
  const corner = (start: Point, apex: Point, end: Point): Point[] => {
    const handle = (from: Point): Point => [from[0] + (apex[0] - from[0]) * ARC_HANDLE, from[1] + (apex[1] - from[1]) * ARC_HANDLE];
    const curve = [start, handle(start), handle(end), end];
    return Array.from({ length: ARC_STEPS + 1 }, (_, step) => bezier(curve, step / ARC_STEPS));
  };
  return [
    ...corner([left, top + topLeft], [left, top], [left + topLeft, top]),
    ...corner([right - topRight, top], [right, top], [right, top + topRight]),
    ...corner([right, bottom - bottomRight], [right, bottom], [right - bottomRight, bottom]),
    ...corner([left + bottomLeft, bottom], [left, bottom], [left, bottom - bottomLeft]),
  ];
}

export class Canvas {
  readonly width: number;
  readonly height: number;
  readonly #colour: Float64Array;

  constructor(width: number, height: number, background: Rgb) {
    this.width = width;
    this.height = height;
    this.#colour = new Float64Array(width * height * CHANNELS);
    for (let i = 0; i < this.#colour.length; i++) this.#colour[i] = background[i % CHANNELS];
  }

  fill(contours: Contour[], colour: Rgb, opacity = 1): void {
    const ys = contours.flat().map(([, y]) => y);
    const top = Math.max(0, Math.floor(Math.min(...ys)));
    const bottom = Math.min(this.height, Math.ceil(Math.max(...ys)));
    for (let row = top; row < bottom; row++) {
      const coverage = rowCoverage(contours, row, this.width);
      this.#blend(row, coverage, colour, opacity);
    }
  }

  toImage(): RgbImage {
    const pixels = Buffer.alloc(this.#colour.length);
    for (let i = 0; i < pixels.length; i++) pixels[i] = Math.round(this.#colour[i]);
    return { width: this.width, height: this.height, pixels };
  }

  #blend(row: number, coverage: Float64Array, colour: Rgb, opacity: number): void {
    for (let x = 0; x < this.width; x++) {
      const alpha = Math.min(1, coverage[x]) * opacity;
      if (alpha === 0) continue;
      const at = (row * this.width + x) * CHANNELS;
      for (let c = 0; c < CHANNELS; c++) this.#colour[at + c] += (colour[c] - this.#colour[at + c]) * alpha;
    }
  }
}

function rowCoverage(contours: Contour[], row: number, width: number): Float64Array {
  const coverage = new Float64Array(width);
  for (let sub = 0; sub < SUBSCANLINES; sub++) {
    const y = row + (sub + 0.5) / SUBSCANLINES;
    for (const [from, to] of filledSpans(crossings(contours, y))) addSpan(coverage, from, to);
  }
  return coverage;
}

function crossings(contours: Contour[], y: number): Crossing[] {
  const found: Crossing[] = [];
  for (const contour of contours) {
    contour.forEach(([x1, y1], i) => {
      const [x2, y2] = contour[(i + 1) % contour.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) found.push({ x: x1 + ((y - y1) / (y2 - y1)) * (x2 - x1), winding: y2 > y1 ? 1 : -1 });
    });
  }
  return found.sort((a, b) => a.x - b.x);
}

function filledSpans(sorted: Crossing[]): [number, number][] {
  const spans: [number, number][] = [];
  let winding = 0;
  sorted.forEach(({ x, winding: step }, i) => {
    winding += step;
    if (winding !== 0 && i + 1 < sorted.length) spans.push([x, sorted[i + 1].x]);
  });
  return spans;
}

function addSpan(coverage: Float64Array, from: number, to: number): void {
  const start = Math.max(0, from);
  const end = Math.min(coverage.length, to);
  for (let x = Math.floor(start); x < end; x++) {
    coverage[x] += (Math.min(end, x + 1) - Math.max(start, x)) / SUBSCANLINES;
  }
}
