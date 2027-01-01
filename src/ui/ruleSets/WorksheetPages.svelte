<script lang="ts">
  import { PAGE_MARGIN, type Slice, type WorksheetPageLayout } from '../../engine/worksheetLayout';
  import type { PDFDocumentProxy } from '../../pdf/pdfjs';
  import { drawWhileNearScreen, recentPageImages } from '../pageImages';
  import { workingSpaceKeys } from './worksheetPreview';

  interface Props {
    doc: PDFDocumentProxy;
    pages: WorksheetPageLayout[];
    pageSize: [number, number];
    sizes: { width: number; height: number }[];
    flashing: Set<string>;
    name: string;
    zoom: number;
  }

  let { doc, pages, pageSize, sizes, flashing, name, zoom }: Props = $props();

  const keys = $derived(workingSpaceKeys(pages));
  const [width, height] = $derived(pageSize);
  const sourceImage = $derived(recentPageImages(doc));

  function drawWhenReady(pageNumber: number, draw: (image: HTMLCanvasElement) => void) {
    let cancelled = false;
    sourceImage(pageNumber)
      .then((image) => {
        if (!cancelled) draw(image);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }

  function drawSlice(canvas: HTMLCanvasElement, slice: Slice) {
    let shown = slice;
    const drawing = drawWhileNearScreen(canvas, () => drawWhenReady(shown.page, (image) => copySlice(canvas, image, shown)));
    return {
      update(next: Slice) {
        shown = next;
        drawing.redraw();
      },
      destroy: drawing.destroy,
    };
  }

  function copySlice(canvas: HTMLCanvasElement, image: HTMLCanvasElement, slice: Slice) {
    const scale = image.width / (sizes[slice.page - 1]?.width ?? width);
    canvas.width = image.width;
    canvas.height = Math.max(1, Math.round((slice.bottom - slice.top) * scale));
    canvas.getContext('2d')?.drawImage(image, 0, slice.top * scale, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  }

  function drawWholePage(canvas: HTMLCanvasElement, pageNumber: number) {
    return drawWhileNearScreen(canvas, () =>
      drawWhenReady(pageNumber, (image) => {
        canvas.width = image.width;
        canvas.height = image.height;
        canvas.getContext('2d')?.drawImage(image, 0, 0);
      }),
    );
  }

  const pct = (points: number, of: number) => `${(points / of) * 100}%`;
  const sliceWidth = (s: Slice) => pct((sizes[s.page - 1]?.width ?? width) * s.scale, width);
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="page-scroller" role="region" aria-label="Worksheet from {name}" tabindex="0">
  <div class="page-column" style:--zoom={zoom / 100}>
    {#each pages as page, i (i)}
      {@const size = page.sourcePage === null ? { width, height } : (sizes[page.sourcePage - 1] ?? { width, height })}
      <div class="pdf-page" style:aspect-ratio="{size.width} / {size.height}" role="img" aria-label="Worksheet page {i + 1} of {pages.length}">
        {#if page.sourcePage !== null}
          <canvas class="whole" use:drawWholePage={page.sourcePage}></canvas>
        {:else}
          {#each page.slices as slice, s (s)}
            <canvas
              class="slice"
              style:top={pct(slice.y, height)}
              style:height={pct((slice.bottom - slice.top) * slice.scale, height)}
              style:width={sliceWidth(slice)}
              use:drawSlice={slice}
            ></canvas>
          {/each}
          {#each page.workingSpaces as space, w (keys[i][w])}
            <div
              class="space"
              class:flash={flashing.has(keys[i][w])}
              style:top={pct(space.top, height)}
              style:height={pct(space.bottom - space.top, height)}
              style:left={pct(PAGE_MARGIN, width)}
              style:right={pct(PAGE_MARGIN, width)}
            >
              <span class="space-label">Working space · {space.label}</span>
            </div>
          {/each}
        {/if}
      </div>
    {/each}
  </div>
</div>

<style>
  .pdf-page {
    overflow: hidden;
  }
  canvas {
    position: absolute;
    left: 0;
    display: block;
  }
  .whole {
    top: 0;
    width: 100%;
    height: 100%;
  }
  .space {
    position: absolute;
    box-sizing: border-box;
    display: flex;
    align-items: flex-start;
    justify-content: flex-end;
    padding: 6px;
    border: 1px dashed var(--line-strong);
    border-radius: 3px;
  }
  .space-label {
    padding: 1px 4px;
    color: var(--muted);
    font: 600 11px/1.2 var(--font-ui);
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: no-preference) {
    .space.flash {
      animation: flash 700ms var(--ease-out);
    }
  }
  @keyframes flash {
    from {
      background: color-mix(in srgb, var(--accent-soft) 85%, transparent);
    }
    to {
      background: transparent;
    }
  }
</style>
