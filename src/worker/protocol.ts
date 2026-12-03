import type { BuildResult, Plan, ReviewOverrides, RuleSet, WorksheetOptions } from '../engine';
import type { PdfTextPage } from '../pdf/readPdfText';

// Messages between the UI thread and the engine worker. Source PDF bytes are
// transferred (not copied) and only ever held in memory.

export type EngineRequest =
  | {
      id: number;
      kind: 'build';
      sourcePdf: Uint8Array;
      ruleSet: RuleSet;
      options: WorksheetOptions;
      reviewOverrides: ReviewOverrides;
      /** An earlier Plan for this Source PDF: only re-render, don't detect again. */
      plan?: Plan;
    }
  | { id: number; kind: 'readText'; pdf: Uint8Array };

export type EngineResponse =
  | { id: number; ok: true; kind: 'build'; result: BuildResult }
  | { id: number; ok: true; kind: 'readText'; pages: PdfTextPage[] }
  | { id: number; ok: false; error: string };
