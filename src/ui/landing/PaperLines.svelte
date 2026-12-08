<script lang="ts">
  import type { PaperLine } from './paper';

  let { lines }: { lines: PaperLine[] } = $props();
</script>

{#each lines as line, j (j)}
  <span class="line" class:bold={line.bold} style:--x={line.x} style:--y={line.top} style:--size={line.size}>{line.text}</span>
{/each}

<style>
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
</style>
