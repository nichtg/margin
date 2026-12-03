// Single import point for pdf.js. The legacy build runs both in browsers and
// in Node (Vitest). The browser worker entry sets GlobalWorkerOptions.workerSrc.
export * from 'pdfjs-dist/legacy/build/pdf.mjs';
