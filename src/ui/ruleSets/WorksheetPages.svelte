<script lang="ts">
  import { PAGE_MARGIN, type Slice, type WorksheetPageLayout } from '../../engine/worksheetLayout';
  import type { PDFDocumentProxy } from '../../pdf/pdfjs';
  import { RENDER_SCALE } from '../pageImages';
  import { workingSpaceKeys } from './worksheetPreview';

  interface Props {
    doc: PDFDocumentProxy;
    pages: WorksheetPageLayout[];
    pageSize: [number, number];
    sizes: { width: number; height: number }[];
    flashing: Set<string>;
    name: string;
  }

  let { doc, pages, pageSize, sizes, flashing, name }: Props = $props();

  const keys = $derived(workingSpaceKeys(pages));
  const [width, height] = $derived(pageSize);
  let images: { doc: PDFDocumentProxy; pages: Record<number, Promise<HTMLCanvasElement>> } | null = null;

  function sourceImage(pageNumber: number): Promise<HTMLCanvasElement> {
    if (images?.doc !== doc) images = { doc, pages: {} };
    images.pages[pageNumber] ??= doc.getPage(pageNumber).then(async (page) => {
      const viewport = page.getViewport({ scale: RENDER_SCALE });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvas, viewport }).promise;
      return canvas;
    });
    return images.pages[pageNumber];
  }

  function drawSlice(canvas: HTMLCanvasElement, slice: Slice) {
    const draw = (s: Slice) => {
      const sourceWidth = sizes[s.page - 1]?.width ?? width;
      canvas.width = Math.round(sourceWidth * RENDER_SCALE);
      canvas.height = Math.max(1, Math.round((s.bottom - s.top) * RENDER_SCALE));
      sourceImage(s.page)
        .then((image) => canvas.getContext('2d')?.drawImage(image, 0, s.top * RENDER_SCALE, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height))
        .catch(() => {});
    };
    draw(slice);
    return { update: draw };
  }

  function drawPage(canvas: HTMLCanvasElement, pageNumber: number) {
    sourceImage(pageNumber)
      .then((image) => {
        canvas.width = image.width;
        canvas.height = image.height;
        canvas.getContext('2d')?.drawImage(image, 0, 0);
      })
      .catch(() => {});
  }

  const pct = (points: number, of: number) => `${(points / of) * 100}%`;
  const sliceWidth = (s: Slice) => pct((sizes[s.page - 1]?.width ?? width) * s.scale, width);
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="pages" role="region" aria-label="Worksheet from {name}" tabindex="0">
  {#each pages as page, i (i)}
    {@const size = page.sourcePage === null ? { width, height } : (sizes[page.sourcePage - 1] ?? { width, height })}
    <div class="worksheet-page">
      <p class="caption" aria-hidden="true">
        <span>Worksheet page {i + 1}</span>
        {#if page.sourcePage !== null}<span>Cover page (front matter)</span>{/if}
      </p>
      <div class="page" style:aspect-ratio="{size.width} / {size.height}" role="img" aria-label="Worksheet page {i + 1} of {pages.length}">
        {#if page.sourcePage !== null}
          <canvas class="whole" use:drawPage={page.sourcePage}></canvas>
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
    </div>
  {/each}
</div>

<style>
  .pages {
    flex: 1;
    overflow: auto;
    padding: var(--space-4);
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 420px));
    justify-content: center;
    align-content: start;
    gap: var(--space-4);
  }
  .pages:focus-visible {
    outline-offset: -2px;
  }
  .page {
    position: relative;
    overflow: hidden;
    background: var(--paper);
    border-radius: var(--radius-xs);
    box-shadow: 0 0 0 1px var(--line-strong);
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
  .caption {
    display: flex;
    justify-content: space-between;
    margin: 0 0 6px;
    color: var(--muted);
    font: 12px/1.3 var(--font-ui);
  }
  .space-label {
    padding: 1px 4px;
    background: var(--paper);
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
  @media (max-width: 75rem) {
    .pages {
      grid-template-columns: minmax(0, 440px);
      padding: var(--space-3);
    }
  }
</style>
