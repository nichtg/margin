import type { PDFDocumentProxy } from '../pdf/pdfjs';

const PAGE_WIDTH_PX = 736;
const SHARP_PIXEL_RATIO = 2;
const PAGE_IMAGE_WIDTH_PX = PAGE_WIDTH_PX * SHARP_PIXEL_RATIO;
const KEPT_PAGE_IMAGES = 8;
const ONE_SCREEN_AWAY = '100% 0px';

type Cancel = () => void;
type LoadPageImage = (pageNumber: number) => Promise<HTMLCanvasElement>;

export function drawWhileNearScreen(canvas: HTMLCanvasElement, draw: () => Cancel) {
  let cancel: Cancel | null = null;
  const clear = () => {
    cancel?.();
    cancel = null;
    canvas.width = 0;
    canvas.height = 0;
  };
  const observer = new IntersectionObserver(
    (entries) => {
      const near = entries[entries.length - 1].isIntersecting;
      if (near) cancel ??= draw();
      else clear();
    },
    { rootMargin: ONE_SCREEN_AWAY, scrollMargin: ONE_SCREEN_AWAY },
  );
  observer.observe(canvas);
  return {
    redraw() {
      if (!cancel) return;
      cancel();
      cancel = draw();
    },
    destroy() {
      observer.disconnect();
      clear();
    },
  };
}

export function drawPage(doc: PDFDocumentProxy | null, canvas: HTMLCanvasElement, pageNumber: number) {
  return drawWhileNearScreen(canvas, () => {
    let cancelled = false;
    let task: { cancel: () => void } | null = null;
    doc
      ?.getPage(pageNumber)
      .then((page) => {
        if (cancelled) return;
        const render = page.render({ canvas, viewport: sizeToPage(canvas, page) });
        task = render;
        return render.promise;
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      task?.cancel();
    };
  });
}

export function recentPageImages(doc: PDFDocumentProxy): LoadPageImage {
  const images = new Map<number, Promise<HTMLCanvasElement>>();
  return (pageNumber) => {
    const image = images.get(pageNumber) ?? pageImage(doc, pageNumber);
    images.delete(pageNumber);
    images.set(pageNumber, image);
    const [oldest] = images.keys();
    if (images.size > KEPT_PAGE_IMAGES) images.delete(oldest);
    return image;
  };
}

async function pageImage(doc: PDFDocumentProxy, pageNumber: number): Promise<HTMLCanvasElement> {
  const page = await doc.getPage(pageNumber);
  const canvas = document.createElement('canvas');
  await page.render({ canvas, viewport: sizeToPage(canvas, page) }).promise;
  return canvas;
}

function sizeToPage(canvas: HTMLCanvasElement, page: Awaited<ReturnType<PDFDocumentProxy['getPage']>>) {
  const viewport = page.getViewport({ scale: PAGE_IMAGE_WIDTH_PX / page.getViewport({ scale: 1 }).width });
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  return viewport;
}
