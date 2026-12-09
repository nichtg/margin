import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LandingPaper, PaperBlock } from '../src/ui/landing/paper';
import { encodePng, type RgbImage } from './png.ts';
import { Canvas, hex, rectangle, roundedRectangle, type Box, type Contour, type Rgb } from './raster.ts';
import { readCffFont, UNITS_PER_EM, type Font } from './cffFont.ts';
import { rootTokens } from '../tests/support/css.ts';

const repo = join(import.meta.dirname, '..');
export const LINK_PREVIEW_FILE = join(repo, 'public', 'link-preview.png');

const WIDTH = 1200;
const HEIGHT = 630;

const tokens = rootTokens();
const token = (name: string): Rgb => hex(tokens.get(name)!);
const DESK_CREAM = token('--bg');
const PAGE_WHITE = token('--paper');
const NOTEBOOK_INK = token('--ink');
const PENCIL_GREY = token('--muted');
const RULED_EDGE = token('--line-strong');
const BOUND_BLACK = token('--accent');
const BOUND_BLACK_DEEP = token('--accent-hover');
const COVER_CREAM = token('--accent-ink');

const MARGIN_PX = 80;
const PAGE_WIDTH_PX = 470;
const PAGE_TOP_PX = 156;
const PAGE_CORNER_PX = 3;
const MARK = { left: MARGIN_PX, top: 40, width: 48, height: 48 };
const MARK_CORNERS_PX = [6, 13, 13, 6];
const MARK_SPINE_PX = 4.5;
const MARK_LETTER_PX = 30;
const WORDMARK_PX = 40;
const WORDMARK_GAP_PX = 16;
const CAPTION_PX = 22;
const CAPTION_BASELINE_PX = 136;
const ARROW = { gap: 24, shaft: 2, headHalfWidth: 10, headLength: 14 };

const WORKING_SPACE_INSET_PT = 36;
const WORKING_SPACE_GAP_PT = 4;
const RULE_PITCH_PX = 14;
const RULE_OPACITY = 0.14;
const ASCENT_EM = 0.8;

interface Fonts {
  regular: Font;
  bold: Font;
  italic: Font;
}

interface Text {
  font: Font;
  size: number;
  colour: Rgb;
}

interface PlacedText {
  text: string;
  left: number;
  baseline: number;
}

interface Caption {
  caption: string;
  left: number;
}

export function makeLinkPreview(): RgbImage {
  const paper: LandingPaper = JSON.parse(readFileSync(join(repo, 'src', 'ui', 'landing', 'paper.json'), 'utf8'));
  const fonts = loadFonts();
  const canvas = new Canvas(WIDTH, HEIGHT, DESK_CREAM);
  const scale = PAGE_WIDTH_PX / paper.pageSize[0];
  const sourceLeft = MARGIN_PX;
  const worksheetLeft = WIDTH - MARGIN_PX - PAGE_WIDTH_PX;

  drawWordmark(canvas, fonts);
  drawCaption(canvas, { font: fonts.italic, size: CAPTION_PX, colour: PENCIL_GREY }, { caption: 'Past-year paper', left: sourceLeft });
  drawCaption(canvas, { font: fonts.italic, size: CAPTION_PX, colour: PENCIL_GREY }, { caption: 'Worksheet', left: worksheetLeft });
  drawArrow(canvas, sourceLeft + PAGE_WIDTH_PX, worksheetLeft);

  const page = (left: number) => ({ left, top: PAGE_TOP_PX, width: PAGE_WIDTH_PX, height: paper.pageSize[1] * scale });
  drawPage(canvas, page(sourceLeft));
  drawPage(canvas, page(worksheetLeft));
  for (const block of paper.blocks) {
    drawBlock(canvas, fonts, { block, left: sourceLeft, top: PAGE_TOP_PX + block.source.top * scale, scale });
    if (block.worksheet.page !== 1) continue;
    const top = PAGE_TOP_PX + block.worksheet.top * scale;
    drawBlock(canvas, fonts, { block, left: worksheetLeft, top, scale });
    drawWorkingSpace(canvas, { block, left: worksheetLeft, top, scale });
  }
  return canvas.toImage();
}

function loadFonts(): Fonts {
  const font = (name: string) => readCffFont(join(repo, 'node_modules', 'pdfjs-dist', 'standard_fonts', `${name}.pfb`));
  return { regular: font('FoxitSerif'), bold: font('FoxitSerifBold'), italic: font('FoxitSerifItalic') };
}

function drawText(canvas: Canvas, { font, size, colour }: Text, { text, left, baseline }: PlacedText): void {
  const contours: Contour[] = [];
  let x = left;
  for (const char of text) {
    const glyph = font.glyph(char);
    const toPixels = size / UNITS_PER_EM;
    contours.push(...glyph.contours.map((c) => c.map(([gx, gy]): [number, number] => [x + gx * toPixels, baseline - gy * toPixels])));
    x += glyph.advance * toPixels;
  }
  if (contours.length > 0) canvas.fill(contours, colour);
}

function drawWordmark(canvas: Canvas, fonts: Fonts): void {
  canvas.fill([roundedRectangle(MARK, MARK_CORNERS_PX)], BOUND_BLACK);
  const spine = { left: MARK.left, top: MARK.top + MARK_CORNERS_PX[0], width: MARK_SPINE_PX, height: MARK.height - 2 * MARK_CORNERS_PX[0] };
  canvas.fill([rectangle(spine)], BOUND_BLACK_DEEP);
  const letter = { font: fonts.bold, size: MARK_LETTER_PX, colour: COVER_CREAM };
  const letterLeft = MARK.left + MARK_SPINE_PX / 2 + (MARK.width - fonts.bold.widthOf('M', MARK_LETTER_PX)) / 2;
  const middle = MARK.top + MARK.height / 2;
  drawText(canvas, letter, { text: 'M', left: letterLeft, baseline: middle + (MARK_LETTER_PX * capHeight(fonts.bold)) / 2 });
  const wordmark = { font: fonts.bold, size: WORDMARK_PX, colour: NOTEBOOK_INK };
  drawText(canvas, wordmark, {
    text: 'Margin',
    left: MARK.left + MARK.width + WORDMARK_GAP_PX,
    baseline: middle + (WORDMARK_PX * capHeight(fonts.bold)) / 2,
  });
}

function capHeight(font: Font): number {
  const ys = font.glyph('H').contours.flat().map(([, y]) => y);
  return Math.max(...ys) / UNITS_PER_EM;
}

function drawCaption(canvas: Canvas, text: Text, { caption, left }: Caption): void {
  drawText(canvas, text, { text: caption, left, baseline: CAPTION_BASELINE_PX });
}

function drawArrow(canvas: Canvas, sourceRight: number, worksheetLeft: number): void {
  const from = sourceRight + ARROW.gap;
  const to = worksheetLeft - ARROW.gap;
  const y = PAGE_TOP_PX + (HEIGHT - PAGE_TOP_PX) / 2;
  canvas.fill([rectangle({ left: from, top: y - ARROW.shaft / 2, width: to - from - ARROW.headHalfWidth, height: ARROW.shaft })], PENCIL_GREY);
  canvas.fill(
    [
      [
        [to - ARROW.headLength, y - ARROW.headHalfWidth],
        [to, y],
        [to - ARROW.headLength, y + ARROW.headHalfWidth],
      ],
    ],
    PENCIL_GREY,
  );
}

function drawPage(canvas: Canvas, page: Box): void {
  const corners = [PAGE_CORNER_PX, PAGE_CORNER_PX, PAGE_CORNER_PX, PAGE_CORNER_PX];
  canvas.fill([roundedRectangle(page, corners)], RULED_EDGE);
  canvas.fill([roundedRectangle({ left: page.left + 1, top: page.top + 1, width: page.width - 2, height: page.height - 2 }, corners)], PAGE_WHITE);
}

interface PlacedBlock {
  block: PaperBlock;
  left: number;
  top: number;
  scale: number;
}

function drawBlock(canvas: Canvas, fonts: Fonts, { block, left, top, scale }: PlacedBlock): void {
  for (const line of block.lines) {
    const text = { font: line.bold ? fonts.bold : fonts.regular, size: line.size * scale, colour: NOTEBOOK_INK };
    drawText(canvas, text, { text: line.text, left: left + line.x * scale, baseline: top + (line.top + line.size * ASCENT_EM) * scale });
  }
}

function drawWorkingSpace(canvas: Canvas, { block, left, top, scale }: PlacedBlock): void {
  if (block.workingSpace === 0) return;
  const spaceTop = top + (block.source.bottom - block.source.top + WORKING_SPACE_GAP_PT) * scale;
  const spaceBottom = spaceTop + (block.workingSpace - 2 * WORKING_SPACE_GAP_PT) * scale;
  const spaceLeft = left + WORKING_SPACE_INSET_PT * scale;
  const spaceWidth = PAGE_WIDTH_PX - 2 * WORKING_SPACE_INSET_PT * scale;
  const rules: Contour[] = [];
  for (let y = Math.round(spaceTop) + RULE_PITCH_PX; y < spaceBottom; y += RULE_PITCH_PX) rules.push(rectangle({ left: spaceLeft, top: y, width: spaceWidth, height: 1 }));
  canvas.fill(rules, BOUND_BLACK, RULE_OPACITY);
}

if (import.meta.main) writeFileSync(LINK_PREVIEW_FILE, encodePng(makeLinkPreview()));
