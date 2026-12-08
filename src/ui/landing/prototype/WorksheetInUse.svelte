<!--
  PROTOTYPE, throwaway. spec/46's "Ready to write on" (../WorksheetInUse.svelte), restyled for
  VariantFinal: the section and its heading live in VariantFinal (so they take its .split grid and
  h2), and this renders the note and the two frames into that grid's content column. Flat Desk
  Rule: line frames only, no shadows, no hover. Captions use the hero caption's italic serif.
-->
<script lang="ts">
  import { blockHeight, paper } from '../paper';
  import PaperLines from '../PaperLines.svelte';
  import { reveal } from '../reveal';

  const [width, height] = paper.pageSize;
  const firstPage = paper.blocks.filter((b) => b.worksheet.page === 1);
  const answered = firstPage.find((b) => b.workingSpace > 0)!;
  const HAND_LINE_DROP_PT = 28;
  const answerTop = answered.worksheet.top + blockHeight(answered) + HAND_LINE_DROP_PT;
</script>

{#snippet worksheetPage(handwritten: boolean)}
  <div class="page">
    {#each firstPage as block, i (i)}
      <div class="block" style:--top={block.worksheet.top} style:--tall={blockHeight(block)}>
        <PaperLines lines={block.lines} />
        {#if block.workingSpace > 0}<div class="ws" style:--space={block.workingSpace}></div>{/if}
      </div>
    {/each}
    {#if handwritten}<span class="hand" style:--y={answerTop}>f′(x) = 2x − 3</span>{/if}
  </div>
{/snippet}

<p class="note" use:reveal={1}>
  You choose how much working space you get: a quarter page, half a page, a whole page or a page of its own, blank, lined or grid.
</p>
<div class="frames" style:--w={width} style:--h={height}>
  <figure class="tablet" use:reveal={2}>
    <div class="device" aria-hidden="true">
      <div class="screen">{@render worksheetPage(true)}</div>
      <svg class="stylus" viewBox="0 0 12 220" fill="none">
        <path d="M2 2h8v186l-4 30-4-30z" />
        <path d="M2 188h8" />
      </svg>
    </div>
    <figcaption>On a tablet</figcaption>
  </figure>
  <figure class="a4" use:reveal={3}>
    <div class="sheet" aria-hidden="true">{@render worksheetPage(false)}</div>
    <figcaption>Printed on A4</figcaption>
  </figure>
</div>

<style>
  /* Sits in VariantFinal's .split content column, beside the heading like the How it works list. */
  .note {
    grid-column: 2;
    max-width: 38rem;
    margin: 0;
    padding-top: 16px;
    font-size: 15px;
    line-height: 1.6;
    color: var(--muted);
  }
  .frames {
    --frame: color-mix(in srgb, var(--ink) 55%, transparent);
    grid-column: 2;
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: 32px 56px;
    align-items: end;
    margin-top: 8px;
  }
  figure {
    margin: 0;
  }
  figcaption {
    margin-top: 14px;
    text-align: center;
    font: italic 14px/1.4 var(--font-display);
    color: var(--muted);
  }

  .device {
    position: relative;
    margin-right: 32px;
    padding: 18px;
    border: 1.5px solid var(--frame);
    border-radius: var(--radius-lg);
  }
  .screen {
    aspect-ratio: 3 / 4;
    overflow: hidden;
    outline: 1px solid var(--line);
  }
  .stylus {
    position: absolute;
    left: calc(100% + 14px);
    bottom: 8%;
    width: 12px;
    height: 60%;
    stroke: var(--frame);
    stroke-width: 1.5;
    stroke-linejoin: round;
    overflow: visible;
  }
  .sheet {
    aspect-ratio: var(--w) / var(--h);
    overflow: hidden;
    outline: 1px solid var(--line-strong);
    outline-offset: -1px;
    border-radius: 3px;
  }

  .page {
    --crop-pt: 44;
    --ws-inset-pt: 56;
    --hand-left-pt: 84;
    --hand-size-pt: 17;
    --readable-width: max(100%, var(--w) * var(--min-pt));
    --pt: max(var(--min-pt), 100cqw / var(--w));
    position: relative;
    width: var(--readable-width);
    margin-left: max(var(--crop-pt) * var(--min-pt) * -1, 100% - var(--readable-width));
    aspect-ratio: var(--w) / var(--h);
    container-type: inline-size;
    background: var(--paper);
    color: var(--ink);
    font-family: var(--font-display);
  }
  .block {
    position: absolute;
    left: 0;
    right: 0;
    top: calc(var(--top) * var(--pt));
    height: calc(var(--tall) * var(--pt));
  }
  .ws {
    position: absolute;
    top: 100%;
    left: calc(var(--ws-inset-pt) * var(--pt));
    right: calc(var(--ws-inset-pt) * var(--pt));
    height: calc(var(--space) * var(--pt));
    background: var(--ws-pattern);
  }
  .hand {
    position: absolute;
    left: calc(var(--hand-left-pt) * var(--pt));
    top: calc(var(--y) * var(--pt));
    font: italic 400 calc(var(--hand-size-pt) * var(--pt)) / 1 var(--font-display);
    color: var(--ink-2);
    white-space: nowrap;
  }

  /* VariantFinal's .split drops to one column here. */
  @media (max-width: 52rem) {
    .note,
    .frames {
      grid-column: 1;
    }
    .note {
      padding-top: 0;
    }
  }
  @media (max-width: 40rem) {
    .frames {
      grid-template-columns: minmax(0, 1fr);
      gap: 40px;
    }
    .device {
      margin-right: 28px;
      padding: 12px;
    }
    .stylus {
      left: calc(100% + 10px);
    }
  }
</style>
