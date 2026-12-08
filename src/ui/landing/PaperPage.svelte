<script lang="ts">
  import { paper, type PaperMode, shownHeight, worksheetTop } from './paper';

  let { mode }: { mode: PaperMode } = $props();

  const [width] = paper.pageSize;
</script>

<div class="page" class:worksheet={mode === 'worksheet'} style:--w={width} style:--h={shownHeight} aria-hidden="true">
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
    --pt: max(var(--min-pt), 100cqw / var(--w));
    position: relative;
    aspect-ratio: var(--w) / var(--h);
    container-type: inline-size;
    overflow: hidden;
    background: var(--paper);
    color: var(--ink);
    border-radius: 3px;
    outline: 1px solid var(--line-strong);
    outline-offset: -1px;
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
    border-radius: var(--radius-xs);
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
