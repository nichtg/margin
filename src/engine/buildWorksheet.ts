import { PDFDocument } from 'pdf-lib';
import type { BuildResult, ReviewOverrides, RuleSet, WorksheetOptions } from './types';

/**
 * The Engine's single entry point: Source PDF in, Plan and Worksheet out.
 *
 * Scaffold behaviour: every page is copied unchanged into a new PDF. Question
 * detection and Working Space arrive in later tickets behind this signature.
 */
export async function buildWorksheet(
  sourcePdf: Uint8Array,
  _ruleSet: RuleSet,
  _options: WorksheetOptions,
  _reviewOverrides: ReviewOverrides,
): Promise<BuildResult> {
  let source: PDFDocument;
  try {
    source = await PDFDocument.load(sourcePdf);
  } catch (e) {
    return {
      plan: { status: 'invalid', message: `Not a readable PDF file (${(e as Error).message}).`, pageCount: 0 },
      worksheetPdf: null,
    };
  }

  const worksheet = await PDFDocument.create();
  const pages = await worksheet.copyPages(source, source.getPageIndices());
  for (const page of pages) worksheet.addPage(page);

  return {
    plan: { status: 'ok', pageCount: pages.length },
    worksheetPdf: await worksheet.save(),
  };
}
