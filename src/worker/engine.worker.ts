/// <reference lib="webworker" />
import pdfjsWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { buildWorksheet } from '../engine';
import { GlobalWorkerOptions } from '../pdf/pdfjs';
import { readPdfText } from '../pdf/readPdfText';
import type { EngineRequest, EngineResponse } from './protocol';

GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

declare const self: DedicatedWorkerGlobalScope;

// Requests are handled one at a time, so only one Source PDF is processed at once.
let queue = Promise.resolve();

self.onmessage = (event: MessageEvent<EngineRequest>) => {
  queue = queue.then(() => handle(event.data));
};

async function handle(req: EngineRequest): Promise<void> {
  try {
    if (req.kind === 'build') {
      const result = await buildWorksheet(req.sourcePdf, req.ruleSet, req.options, req.reviewOverrides, req.plan);
      const transfer = result.worksheetPdf ? [result.worksheetPdf.buffer as ArrayBuffer] : [];
      post({ id: req.id, ok: true, kind: 'build', result }, transfer);
    } else {
      post({ id: req.id, ok: true, kind: 'readText', pages: await readPdfText(req.pdf) });
    }
  } catch (e) {
    post({ id: req.id, ok: false, error: e instanceof Error ? e.message : String(e) });
  }
}

function post(res: EngineResponse, transfer: Transferable[] = []) {
  self.postMessage(res, transfer);
}
