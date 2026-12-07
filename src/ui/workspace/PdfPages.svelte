<script lang="ts">
  import { onDestroy, onMount, type Snippet } from 'svelte';
  import type { PDFDocumentProxy } from '../../pdf/pdfjs';

  interface Props {
    // The PDF to draw; the component is keyed on it, so a new PDF remounts it.
    pdf: Uint8Array;
    name: string;
    // Whether the pages are a Worksheet or the paper's Source PDF.
    kind?: 'worksheet' | 'source';
    // Page width in percent of the normal width.
    zoom?: number;
    // Drawn over each page, given its 1-based number and every page's height in points.
    overlay?: Snippet<[page: number, heights: number[]]>;
    // Told how many pages there are, once they are read.
    onpages?: (count: number) => void;
  }

  let { pdf, name, kind = 'worksheet', zoom = 100, overlay, onpages }: Props = $props();

  // Pixels per point the pages are drawn at; CSS scales them to fit.
  const RENDER_SCALE = 1.5;

  let doc = $state.raw<PDFDocumentProxy | null>(null);
  let sizes = $state.raw<{ width: number; height: number }[]>([]);
  const heights = $derived(sizes.map((s) => s.height));
  let error = $state('');
  let closed = false;

  // pdf.js is loaded on the main thread only once a page is shown.
  onMount(async () => {
    try {
      const [pdfjs, worker] = await Promise.all([import('../../pdf/pdfjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]);
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      // pdf.js takes ownership of the bytes it is given, so it gets a copy.
      const loaded = await pdfjs.getDocument({ data: pdf.slice() }).promise;
      const pageSizes = [];
      for (let n = 1; n <= loaded.numPages; n++) {
        const [x0, y0, x1, y1] = (await loaded.getPage(n)).view;
        pageSizes.push({ width: x1 - x0, height: y1 - y0 });
      }
      if (closed) return void loaded.loadingTask.destroy();
      doc = loaded;
      sizes = pageSizes;
      onpages?.(pageSizes.length);
    } catch {
      error = kind === 'worksheet' ? `Couldn’t show the worksheet for ${name}. Download it to see it.` : `Couldn’t show the pages of ${name}.`;
    }
  });

  onDestroy(() => {
    closed = true;
    doc?.loadingTask.destroy();
  });

  function renderPage(canvas: HTMLCanvasElement, pageNumber: number) {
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
</script>

{#if error}
  <p class="error" role="alert">{error}</p>
{:else}
  <div class="pages" style:--zoom={zoom / 100} aria-label="{kind === 'worksheet' ? 'Worksheet' : 'Source PDF'} pages" role="group">
    {#each sizes as size, i (i)}
      <!-- With an overlay, the page holds controls, so it is a group rather than an image. -->
      <div
        class="page"
        data-page={i + 1}
        style:aspect-ratio="{size.width} / {size.height}"
        role={overlay ? 'group' : 'img'}
        aria-label="Page {i + 1} of {sizes.length}"
      >
        <canvas use:renderPage={i + 1} aria-hidden={overlay ? 'true' : undefined}></canvas>
        {@render overlay?.(i + 1, heights)}
      </div>
    {/each}
  </div>
{/if}

<style>
  .pages {
    margin: 0 auto;
    width: min(calc(46rem * var(--zoom, 1)), calc(100% * var(--zoom, 1)));
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .page {
    position: relative;
    background: var(--paper);
    border-radius: var(--radius-xs);
    box-shadow: var(--e2);
    overflow: hidden;
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
  .error {
    margin: 0;
    color: var(--danger);
  }
</style>
