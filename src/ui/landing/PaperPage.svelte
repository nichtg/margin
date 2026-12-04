<script lang="ts">
  import { paper } from './paper';

  // The first page of the synthetic paper, or of the worksheet Margin built from it, trimmed below the content.
  // Switching mode slides each block to its new place and grows the working space in.
  let { mode }: { mode: 'source' | 'worksheet' } = $props();

  const [width, height] = paper.pageSize;
  // A block's distance from the top of worksheet page 1; later pages fall below the visible page.
  const worksheetTop = (b: (typeof paper.blocks)[number]) => (b.worksheet.page - 1) * height + b.worksheet.top;
  const BOTTOM_MARGIN = 36;
  const trimmed = Math.min(
    height,
    BOTTOM_MARGIN +
      Math.max(
        ...paper.blocks.map((b) => b.source.bottom),
        ...paper.blocks.filter((b) => b.worksheet.page === 1).map((b) => worksheetTop(b) + b.source.bottom - b.source.top + b.workingSpace),
      ),
  );
</script>

<div class="page" class:worksheet={mode === 'worksheet'} style:--w={width} style:--h={trimmed} aria-hidden="true">
  {#each paper.blocks as block, i (i)}
    <div
      class="block"
      style:--src={block.source.top}
      style:--out={worksheetTop(block)}
      style:--tall={block.source.bottom - block.source.top}
      style:--space={block.workingSpace}
      style:--d={i}
    >
      {#each block.lines as line, j (j)}
        <span class="line" class:bold={line.bold} style:--x={line.x} style:--y={line.top} style:--size={line.size}>{line.text}</span>
      {/each}
      {#if block.workingSpace > 0}<div class="ws"></div>{/if}
    </div>
  {/each}
</div>

<style>
  .page {
    /* One PDF point, in CSS pixels at the page's current width. */
    --pt: calc(100cqw / var(--w));
    position: relative;
    aspect-ratio: var(--w) / var(--h);
    container-type: inline-size;
    overflow: hidden;
    background: var(--paper);
    color: var(--ink);
    border-radius: 4px;
    box-shadow:
      var(--e2),
      0 0 0 1px var(--shadow-tint);
    font-family: var(--font-display);
  }
  .block {
    position: absolute;
    left: 0;
    right: 0;
    top: calc(var(--src) * var(--pt));
    height: calc(var(--tall) * var(--pt));
    transition: top var(--slow) var(--ease-out);
    transition-delay: calc(var(--d) * 70ms);
  }
  .worksheet .block {
    top: calc(var(--out) * var(--pt));
  }
  .line {
    position: absolute;
    left: calc(var(--x) * var(--pt));
    top: calc(var(--y) * var(--pt));
    font-size: calc(var(--size) * var(--pt));
    line-height: 1;
    white-space: nowrap;
  }
  .bold {
    font-weight: 700;
  }
  .ws {
    position: absolute;
    top: 100%;
    left: calc(36 * var(--pt));
    right: calc(36 * var(--pt));
    height: 0;
    opacity: 0;
    box-sizing: border-box;
    background: var(--ws-pattern);
    border: 1px dashed color-mix(in srgb, var(--accent) 45%, transparent);
    border-radius: 5px;
    transition:
      height var(--slow) var(--ease-out),
      opacity var(--base);
    transition-delay: calc(var(--d) * 70ms + 160ms);
  }
  .worksheet .ws {
    height: calc(var(--space) * var(--pt) - 8px);
    margin-top: 4px;
    opacity: 1;
  }
</style>
