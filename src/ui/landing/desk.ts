import { blockHeight, FOOT_MARGIN_PT, PAGE_HEIGHT, PAGE_WIDTH, paper, type PaperBlock } from './paper';

export type Ruling = 'lined' | 'grid';

export interface PlacedBlock {
  block: PaperBlock;
  top: number;
  space: number;
}

export interface DeskPage {
  placed: PlacedBlock[];
  ruling: Ruling;
  handwriting: string[];
}

export interface Point {
  x: number;
  y: number;
}

const A4_WIDTH_MM = 210;
const MM_PER_PT = A4_WIDTH_MM / PAGE_WIDTH;

function layOutPage(space: number): PlacedBlock[] {
  const placed: PlacedBlock[] = [];
  let y = paper.blocks[0].worksheet.top;
  for (const block of paper.blocks) {
    const blockSpace = block.workingSpace > 0 ? space : 0;
    if (y + blockHeight(block) + blockSpace > PAGE_HEIGHT - FOOT_MARGIN_PT) break;
    placed.push({ block, top: y, space: blockSpace });
    y += blockHeight(block) + blockSpace;
  }
  return placed;
}

const FIRST_STEP = 'f(x+h) − f(x) = 2xh + h² − 3h';

export const printedPage: DeskPage = {
  placed: layOutPage(PAGE_HEIGHT / 4),
  ruling: 'lined',
  handwriting: [FIRST_STEP, 'f′(x) = lim (2x + h − 3) = 2x − 3'],
};

export const tabletPage: DeskPage = {
  placed: layOutPage(PAGE_HEIGHT / 2),
  ruling: 'grid',
  handwriting: [FIRST_STEP, 'f′(x) = 2x − 3'],
};

export const SHEET = { width: A4_WIDTH_MM, height: PAGE_HEIGHT * MM_PER_PT, angle: -2.2, mmPerPt: MM_PER_PT };

const TABLET_SIZE = { width: 180, height: 250, radius: 12, bezel: 9 };
const SCREEN_WIDTH = TABLET_SIZE.width - 2 * TABLET_SIZE.bezel;
const SCREEN_HEIGHT = SCREEN_WIDTH * (PAGE_HEIGHT / PAGE_WIDTH);

export const TABLET = {
  ...TABLET_SIZE,
  angle: 1.8,
  screen: {
    x: TABLET_SIZE.bezel,
    y: (TABLET_SIZE.height - SCREEN_HEIGHT) / 2,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    mmPerPt: SCREEN_WIDTH / PAGE_WIDTH,
  },
};

export function firstWorkingSpaceTop(page: DeskPage): number {
  const firstQuestion = page.placed.find((p) => p.space > 0);
  if (!firstQuestion) throw new Error('A desk page needs a question with working space');
  return firstQuestion.top + blockHeight(firstQuestion.block);
}

function rotated(point: Point, degrees: number, centre: Point): Point {
  const radians = (degrees * Math.PI) / 180;
  const dx = point.x - centre.x;
  const dy = point.y - centre.y;
  return {
    x: centre.x + dx * Math.cos(radians) - dy * Math.sin(radians),
    y: centre.y + dx * Math.sin(radians) + dy * Math.cos(radians),
  };
}

export interface DeskObject {
  width: number;
  height: number;
  angle: number;
}

export function pointOnDesk(object: DeskObject, objectAt: Point, local: Point): Point {
  const onObject = rotated(local, object.angle, { x: object.width / 2, y: object.height / 2 });
  return { x: objectAt.x + onObject.x, y: objectAt.y + onObject.y };
}
