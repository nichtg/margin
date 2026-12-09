<svelte:options namespace="svg" />

<script lang="ts">
  import { blockHeight } from './paper';
  import { PAGE_W, PAGE_H, type DeskPage } from './desk';

  let { page }: { page: DeskPage } = $props();

  const WORKING_SPACE_INSET_PT = 56;
  const LINE_PITCH_PT = 20;
  const GRID_PITCH_PT = 16;
  const HAND_LEFT_PT = 84;
  const HAND_INDENT_PT = 18;
  const HAND_ABOVE_RULE_PT = 3;
  const CAP_HEIGHT = 0.8;

  const left = WORKING_SPACE_INSET_PT;
  const right = PAGE_W - WORKING_SPACE_INSET_PT;
  const pitch = $derived(page.ruling === 'lined' ? LINE_PITCH_PT : GRID_PITCH_PT);
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  const handwrittenIn = $derived(page.placed.findIndex((p) => p.space > 0));
</script>

<rect class="sheet" width={PAGE_W} height={PAGE_H} />
{#each page.placed as placed, i (i)}
  {@const top = blockHeight(placed.block)}
  {@const rows = Math.floor(placed.space / pitch)}
  <g transform="translate(0 {placed.top})">
    {#each placed.block.lines as line, j (j)}
      <text class="type" class:bold={line.bold} x={line.x} y={line.top + line.size * CAP_HEIGHT} font-size={line.size}>{line.text}</text>
    {/each}
    {#if placed.space > 0 && page.ruling === 'lined'}
      {#each range(rows) as r (r)}
        <line class="rule" x1={left} x2={right} y1={top + (r + 1) * pitch} y2={top + (r + 1) * pitch} />
      {/each}
    {:else if placed.space > 0}
      {@const cols = Math.floor((right - left) / pitch)}
      {@const gridLeft = left + ((right - left) % pitch) / 2}
      {#each range(rows + 1) as r (r)}
        <line class="rule" x1={gridLeft} x2={gridLeft + cols * pitch} y1={top + r * pitch} y2={top + r * pitch} />
      {/each}
      {#each range(cols + 1) as c (c)}
        <line class="rule" x1={gridLeft + c * pitch} x2={gridLeft + c * pitch} y1={top} y2={top + rows * pitch} />
      {/each}
    {/if}
    {#if i === handwrittenIn}
      {#each page.handwriting as step, k (k)}
        <text class="hand" x={HAND_LEFT_PT + (k > 0 ? HAND_INDENT_PT : 0)} y={top + (k + 1) * 2 * pitch - HAND_ABOVE_RULE_PT}>{step}</text>
      {/each}
    {/if}
  </g>
{/each}

<style>
  .sheet {
    fill: var(--paper);
    stroke: var(--line-strong);
    stroke-width: 1;
  }
  .type {
    font-family: var(--font-display);
    fill: var(--ink);
  }
  .bold {
    font-weight: 700;
  }
  .rule {
    stroke: color-mix(in srgb, var(--accent) 20%, transparent);
    stroke-width: 0.75;
  }
  .hand {
    font: italic 400 15px var(--font-display);
    fill: var(--ink-2);
  }
  * {
    vector-effect: non-scaling-stroke;
  }
</style>
