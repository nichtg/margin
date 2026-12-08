<script lang="ts">
  import { paper } from './paper';
  import { reveal } from './reveal';

  const [width, height] = paper.pageSize;
  const firstPage = paper.blocks.filter((b) => b.worksheet.page === 1);
  const answered = firstPage.find((b) => b.workingSpace > 0)!;
  const HAND_LINE_DROP_PT = 28;
  const answerTop = answered.worksheet.top + answered.source.bottom - answered.source.top + HAND_LINE_DROP_PT;
</script>

{#snippet worksheetPage(handwritten: boolean)}
  <div class="page">
    {#each firstPage as block, i (i)}
      <div class="block" style:--top={block.worksheet.top} style:--tall={block.source.bottom - block.source.top}>
        {#each block.lines as line, j (j)}
          <span class="line" class:bold={line.bold} style:--x={line.x} style:--y={line.top} style:--size={line.size}>{line.text}</span>
        {/each}
        {#if block.workingSpace > 0}<div class="ws" style:--space={block.workingSpace}></div>{/if}
      </div>
    {/each}
    {#if handwritten}<span class="hand" style:--y={answerTop}>f′(x) = 2x − 3</span>{/if}
  </div>
{/snippet}

<section id="in-use" class="in-use" aria-labelledby="in-use-title">
  <h2 id="in-use-title" use:reveal>Ready to write on</h2>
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
</section>

<style>
  .in-use {
    --frame: color-mix(in srgb, var(--ink) 55%, transparent);
    display: grid;
    grid-template-columns: 15rem 1fr;
    gap: 24px 64px;
    align-items: start;
    margin-top: 112px;
  }
  .in-use h2 {
    margin: 0;
    padding-top: 8px;
  }
  .note {
    max-width: 34rem;
    margin: 12px 0 0;
    font: italic 400 18px/1.5 var(--font-display);
    color: var(--ink-2);
  }
  .frames {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: 48px 64px;
    align-items: end;
    margin-top: 24px;
  }
  figure {
    margin: 0;
  }
  figcaption {
    margin-top: 16px;
    text-align: center;
    font: italic 400 15px/1.5 var(--font-display);
    color: var(--ink-2);
  }

  .device {
    position: relative;
    margin-right: 40px;
    padding: 20px;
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
    left: calc(100% + 16px);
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
    left: calc(56 * var(--pt));
    right: calc(56 * var(--pt));
    height: calc(var(--space) * var(--pt));
    background: var(--ws-pattern);
  }
  .hand {
    position: absolute;
    left: calc(84 * var(--pt));
    top: calc(var(--y) * var(--pt));
    font: italic 400 calc(17 * var(--pt)) / 1 var(--font-display);
    color: var(--ink-2);
    white-space: nowrap;
  }

  @media (max-width: 52rem) {
    .in-use {
      grid-template-columns: 1fr;
    }
    .note {
      margin-top: 0;
    }
  }
  @media (max-width: 40rem) {
    .in-use {
      margin-top: 72px;
    }
    .frames {
      grid-template-columns: minmax(0, 1fr);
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
