import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from '@cantoo/pdf-lib';

/**
 * Synthetic Source PDF generator for tests. Real university papers are
 * copyrighted and must never be committed, so every fixture is built here,
 * in memory, with a known layout.
 *
 * All coordinates are in points from the TOP-LEFT of the page; `y` for text
 * is the baseline, `y` for images is the image's top edge.
 */

export type FixtureFont = `${StandardFonts}`;

export interface FixtureLine {
  text: string;
  x: number;
  y: number;
  /** Default: Helvetica. */
  font?: FixtureFont;
  /** Default: 11. */
  size?: number;
}

export interface FixtureImage {
  x: number;
  y: number;
  width: number;
  height: number;
  /** PNG bytes. Default: a small solid grey PNG. */
  png?: Uint8Array;
}

/** A horizontal rule (a stroked vector path) at distance `y` from the top. */
export interface FixtureRule {
  x1: number;
  x2: number;
  y: number;
  /** Default: 1. */
  thickness?: number;
}

export interface FixturePage {
  lines?: FixtureLine[];
  images?: FixtureImage[];
  rules?: FixtureRule[];
  /** This page's size; default: the document's `pageSize`. */
  size?: [number, number];
}

/** Repeated on every page. `{page}` and `{pages}` are replaced per page. */
export interface FixtureRepeat {
  lines?: FixtureLine[];
  images?: FixtureImage[];
  rules?: FixtureRule[];
}

export interface SourcePdfSpec {
  pages: FixturePage[];
  header?: FixtureRepeat;
  footer?: FixtureRepeat;
  /** Default: A4 portrait [595.28, 841.89]. */
  pageSize?: [number, number];
}

export const A4: [number, number] = [595.28, 841.89];

/** 1x1 opaque grey PNG. */
const GREY_PNG = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGO4BwAAygDJhXadqQAAAABJRU5ErkJggg==',
  ),
  (ch) => ch.charCodeAt(0),
);

export async function makeSourcePdf(spec: SourcePdfSpec): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fonts = new Map<string, PDFFont>();
  const images = new Map<Uint8Array, PDFImage>();
  const font = async (name: FixtureFont) => {
    let f = fonts.get(name);
    if (!f) fonts.set(name, (f = await doc.embedFont(name)));
    return f;
  };
  const image = async (png: Uint8Array) => {
    let img = images.get(png);
    if (!img) images.set(png, (img = await doc.embedPng(png)));
    return img;
  };

  const pageCount = spec.pages.length;
  const draw = async (page: PDFPage, content: FixturePage, pageNumber: number) => {
    const height = page.getHeight();
    for (const line of content.lines ?? []) {
      const text = line.text
        .replaceAll('{page}', String(pageNumber))
        .replaceAll('{pages}', String(pageCount));
      page.drawText(text, {
        x: line.x,
        y: height - line.y,
        size: line.size ?? 11,
        font: await font(line.font ?? 'Helvetica'),
        color: rgb(0, 0, 0),
      });
    }
    for (const img of content.images ?? []) {
      page.drawImage(await image(img.png ?? GREY_PNG), {
        x: img.x,
        y: height - img.y - img.height,
        width: img.width,
        height: img.height,
      });
    }
    for (const rule of content.rules ?? []) {
      page.drawLine({
        start: { x: rule.x1, y: height - rule.y },
        end: { x: rule.x2, y: height - rule.y },
        thickness: rule.thickness ?? 1,
        color: rgb(0, 0, 0),
      });
    }
  };

  for (const [i, content] of spec.pages.entries()) {
    const page = doc.addPage(content.size ?? spec.pageSize ?? A4);
    if (spec.header) await draw(page, spec.header, i + 1);
    await draw(page, content, i + 1);
    if (spec.footer) await draw(page, spec.footer, i + 1);
  }
  return doc.save();
}
