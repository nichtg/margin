import type { PDFDocumentProxy } from '../pdf/pdfjs';

export const RENDER_SCALE = 2.25;

export function drawPage(doc: PDFDocumentProxy | null, canvas: HTMLCanvasElement, pageNumber: number) {
  let task: { cancel: () => void } | null = null;
  doc?.getPage(pageNumber).then((page) => {
    const viewport = page.getViewport({ scale: RENDER_SCALE });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const render = page.render({ canvas, viewport });
    task = render;
    render.promise.catch(() => {});
  });
  return { destroy: () => task?.cancel() };
}
