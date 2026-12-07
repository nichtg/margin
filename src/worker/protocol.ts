import type { BuildResult, EditorEdits, Plan, RuleSet, WorksheetOptions } from '../engine';
import type { PdfTextPage } from '../pdf/readPdfText';

export type EngineRequest =
  | {
      id: number;
      kind: 'build';
      sourcePdf: Uint8Array;
      ruleSet: RuleSet;
      options: WorksheetOptions;
      edits: EditorEdits;
      plan?: Plan;
    }
  | { id: number; kind: 'readText'; pdf: Uint8Array };

export type EngineResponse =
  | { id: number; ok: true; kind: 'build'; result: BuildResult }
  | { id: number; ok: true; kind: 'readText'; pages: PdfTextPage[] }
  | { id: number; ok: false; error: string };
