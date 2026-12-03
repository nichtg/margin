import { PDFDocument } from 'pdf-lib';
import type { PlannedQuestion, Region, WorkingSpaceAmount } from './types';

/** Working Space height as a fraction of the Worksheet page height. */
const WORKING_SPACE_FRACTION: Record<WorkingSpaceAmount, number> = {
  quarter: 0.25,
  half: 0.5,
  full: 1,
  // "Own page" layout arrives with the Working Space options; until then it is a full page.
  page: 1,
};

export interface RenderOptions {
  workingSpace: WorkingSpaceAmount;
  /** Worksheet page size in points: the Source PDF's page size. */
  pageSize: [number, number];
}

/**
 * Lay out each Question's Regions in order, at their original scale, as
 * vector content (form XObjects) on Worksheet pages, each Question followed by
 * blank Working Space.
 *
 * A Question starts a new page unless it and its Working Space fit in the
 * space left on the current page. Working Space that does not fit below a tall
 * Question goes at the top of a new page.
 */
export async function renderWorksheet(
  source: PDFDocument,
  questions: PlannedQuestion[],
  options: RenderOptions,
): Promise<Uint8Array> {
  const worksheet = await PDFDocument.create();
  const [width, height] = options.pageSize;
  const workingSpace = height * WORKING_SPACE_FRACTION[options.workingSpace];

  let page = worksheet.addPage([width, height]);
  /** Distance from the top of the current page to the next free spot. */
  let cursor = 0;
  const newPage = () => {
    page = worksheet.addPage([width, height]);
    cursor = 0;
  };
  const remaining = () => height - cursor;

  for (const question of questions) {
    const questionHeight = question.regions.reduce((sum, r) => sum + regionHeight(r), 0);
    if (cursor > 0 && questionHeight + workingSpace > remaining()) newPage();

    for (const region of question.regions) {
      if (cursor > 0 && regionHeight(region) > remaining()) newPage();
      const embedded = await worksheet.embedPage(source.getPage(region.page - 1), boundingBox(source, region));
      page.drawPage(embedded, { x: 0, y: height - cursor - embedded.height });
      cursor += embedded.height;
    }

    if (workingSpace > remaining()) newPage();
    cursor += workingSpace;
  }

  return worksheet.save();
}

const regionHeight = (r: Region) => r.bottom - r.top;

/** A Region (top-left coordinates) as a PDF bounding box on its Source PDF page. */
function boundingBox(source: PDFDocument, region: Region) {
  const box = source.getPage(region.page - 1).getCropBox();
  const top = box.y + box.height - region.top;
  return { left: box.x, right: box.x + box.width, top, bottom: top - regionHeight(region) };
}
