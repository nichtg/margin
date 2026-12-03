import type { BuildResult, Plan, ReviewOverrides, RuleSet, WorksheetOptions } from '../engine';
import type { PdfTextPage } from '../pdf/readPdfText';
import type { EngineRequest, EngineResponse } from './protocol';

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type Ok = Extract<EngineResponse, { ok: true }>;

/** UI-side handle on the engine worker. */
export class EngineClient {
  private worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' });
  private nextId = 1;
  private pending = new Map<number, (res: EngineResponse) => void>();

  constructor() {
    this.worker.onmessage = (event: MessageEvent<EngineResponse>) => {
      const resolve = this.pending.get(event.data.id);
      this.pending.delete(event.data.id);
      resolve?.(event.data);
    };
  }

  /**
   * Given an earlier Plan for the same Source PDF, only re-renders it with the
   * Review overrides. The caller's bytes are transferred to the worker and
   * become unusable here.
   */
  async build(
    sourcePdf: Uint8Array,
    ruleSet: RuleSet,
    options: WorksheetOptions,
    reviewOverrides: ReviewOverrides = {},
    plan?: Plan,
  ): Promise<BuildResult> {
    const res = await this.send(
      { kind: 'build', sourcePdf, ruleSet, options, reviewOverrides, plan },
      [sourcePdf.buffer as ArrayBuffer],
    );
    if (res.kind !== 'build') throw new Error('Unexpected engine response');
    return res.result;
  }

  /** Debug readout: text items and positions as pdf.js sees them. Copies the bytes. */
  async readText(pdf: Uint8Array): Promise<PdfTextPage[]> {
    const res = await this.send({ kind: 'readText', pdf: pdf.slice() });
    if (res.kind !== 'readText') throw new Error('Unexpected engine response');
    return res.pages;
  }

  terminate() {
    this.worker.terminate();
  }

  private send(req: DistributiveOmit<EngineRequest, 'id'>, transfer: Transferable[] = []): Promise<Ok> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, (res) => (res.ok ? resolve(res) : reject(new Error(res.error))));
      this.worker.postMessage({ ...req, id } as EngineRequest, transfer);
    });
  }
}
