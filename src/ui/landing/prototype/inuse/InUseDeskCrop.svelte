<!--
  PROTOTYPE, throwaway. "Ready to write on" as a desk seen from above: a printed A4 sheet and an
  11-inch tablet drawn to true relative scale (one SVG user unit = 1 mm), each showing the same
  worksheet with a little handwritten working. The two pages differ only in their Working Space
  (lined quarter page on paper, grid half page on the tablet), and two margin notes name the
  difference, so the copy above stays one line. Flat Desk Rule: line frames, no shadows, no hover.
-->
<script lang="ts">
  import { blockHeight, paper, type PaperBlock } from '../../paper';
  import { reveal } from '../../reveal';

  const [PAGE_W, PAGE_H] = paper.pageSize; // points
  const MM_PER_PT = 210 / PAGE_W;
  const FOOT_PT = 36;
  const WS_INSET_PT = 56;
  const HAND_LEFT_PT = 84;

  type Ruling = 'lined' | 'grid';
  interface Placed {
    block: PaperBlock;
    top: number;
    space: number;
  }

  /** Lays page 1 out again with every question given `space` points of Working Space. */
  function layout(space: number): Placed[] {
    const placed: Placed[] = [];
    let y = paper.blocks[0].worksheet.top;
    for (const block of paper.blocks) {
      const s = block.workingSpace > 0 ? space : 0;
      if (y + blockHeight(block) + s > PAGE_H - FOOT_PT) break;
      placed.push({ block, top: y, space: s });
      y += blockHeight(block) + s;
    }
    return placed;
  }

  const printed = layout(PAGE_H / 4);
  const onTablet = layout(PAGE_H / 2);

  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  const LINE_PITCH = 20;
  const GRID_PITCH = 16;

  // An 11-inch tablet, about 180 x 250 mm; its screen shows the page 162 mm wide.
  const TAB = { x: 238, y: 26, w: 180, h: 250, r: 12, bezel: 9 };
  const SCREEN_W = TAB.w - 2 * TAB.bezel;
  const SCREEN_H = SCREEN_W * (PAGE_H / PAGE_W);
  const SCREEN_Y = (TAB.h - SCREEN_H) / 2;

  // The close-up desk, in mm: wider than any phone so the right edge always runs off.
  // The sheet's blank left margin runs off the left edge so the tablet can rest just clear of the
  // handwriting. The pencil is placed on the desk by its tip, just under the end of the working.
  const CLOSE = {
    w: 300,
    h: 158,
    fade: 9,
    sheet: { x: -12, y: 56 },
    pencil: { tip: { x: 86, y: 141.5 }, r: -4 },
    tab: { x: 96, y: 6 },
    paperNote: { top: 27 },
    tabNote: { top: 5, gap: 4 },
  };
  // The tablet's left bezel edge, in desk mm, at height y (it leans 1.8 degrees about its centre).
  const SIN_TILT = Math.sin((1.8 * Math.PI) / 180);
  const bezelX = (y: number) => CLOSE.tab.x - SIN_TILT * (y - CLOSE.tab.y - TAB.h / 2);
  // The tablet note's tick sits about 20 mm below the note's top; it runs on to the bezel.
  const tickReach = bezelX(CLOSE.tabNote.top + 20) - CLOSE.tab.x + CLOSE.tabNote.gap;
  const closeVars = [
    `--close-w: ${CLOSE.w}`,
    `--close-h: ${CLOSE.h}`,
    `--close-fade: ${CLOSE.fade}`,
    `--paper-note-left: ${CLOSE.sheet.x + 20.3}`,
    `--paper-note-top: ${CLOSE.paperNote.top}`,
    `--tab-note-top: ${CLOSE.tabNote.top}`,
    `--tab-note-right: ${CLOSE.tab.x - CLOSE.tabNote.gap}`,
    `--tick-reach: ${tickReach.toFixed(2)}`,
  ].join('; ');

  const PAPER_HAND = ['f(x+h) − f(x) = 2xh + h² − 3h', 'f′(x) = lim (2x + h − 3) = 2x − 3'];
  const TABLET_HAND = ['f(x+h) − f(x) = 2xh + h² − 3h', 'f′(x) = 2x − 3'];
</script>

{#snippet page(placed: Placed[], ruling: Ruling, hand: string[])}
  <rect class="sheet" width={PAGE_W} height={PAGE_H} />
  {#each placed as p, i (i)}
    <g transform="translate(0 {p.top})">
      {#each p.block.lines as line, j (j)}
        <text class="type" class:bold={line.bold} x={line.x} y={line.top + line.size * 0.8} font-size={line.size}>{line.text}</text>
      {/each}
      {#if p.space > 0}
        {@const top = blockHeight(p.block)}
        {@const left = WS_INSET_PT}
        {@const right = PAGE_W - WS_INSET_PT}
        {@const pitch = ruling === 'lined' ? LINE_PITCH : GRID_PITCH}
        {#if ruling === 'lined'}
          {#each range(Math.floor(p.space / pitch)) as r (r)}
            <line class="rule" x1={left} x2={right} y1={top + (r + 1) * pitch} y2={top + (r + 1) * pitch} />
          {/each}
        {:else}
          {@const rows = Math.floor(p.space / pitch)}
          {@const cols = Math.floor((right - left) / pitch)}
          {@const gl = left + ((right - left) % pitch) / 2}
          {#each range(rows + 1) as r (r)}
            <line class="rule" x1={gl} x2={gl + cols * pitch} y1={top + r * pitch} y2={top + r * pitch} />
          {/each}
          {#each range(cols + 1) as c (c)}
            <line class="rule" x1={gl + c * pitch} x2={gl + c * pitch} y1={top} y2={top + rows * pitch} />
          {/each}
        {/if}
        {#if i === 1}
          {#each hand as h, k (k)}
            <text class="hand" x={HAND_LEFT_PT + (k > 0 ? 18 : 0)} y={top + (k + 1) * 2 * pitch - 3}>{h}</text>
          {/each}
        {/if}
      {/if}
    </g>
  {/each}
{/snippet}

{#snippet pencil()}
  <path d="M10 0H148L170 3.5 148 7H10Z" />
  <path d="M10 0H4A4 4 0 0 0 0 4V3A4 4 0 0 0 4 7H10" />
  <path d="M17 0V7M13.5 0V7M148 0V7" />
  <path class="facet" d="M17 2.3H148M17 4.7H148" />
  <path class="lead" d="M165 2.4L170 3.5 165 4.6Z" />
{/snippet}

{#snippet tablet()}
  <rect class="body" width={TAB.w} height={TAB.h} rx={TAB.r} />
  <svg x={TAB.bezel} y={SCREEN_Y} width={SCREEN_W} height={SCREEN_H} viewBox="0 0 {PAGE_W} {PAGE_H}">
    {@render page(onTablet, 'grid', TABLET_HAND)}
  </svg>
  <rect class="glass" x={TAB.bezel} y={SCREEN_Y} width={SCREEN_W} height={SCREEN_H} rx="2" />
  <g class="tool" transform="translate({TAB.w + 2.5} 46)">
    <path d="M0 0H8.4V150L5.4 163H3L0 150Z" />
    <path d="M0 150H8.4M0 116H8.4" />
  </g>
{/snippet}

<header class="head">
  <h2 id="in-use-title" use:reveal>Ready to write on</h2>
  <p class="line" use:reveal={1}>Print it, or open it on a tablet. You choose how much room each question gets, and how it’s ruled.</p>
</header>

<div class="desk" style={closeVars} use:reveal={2}>
  <p class="note paper-note">
    <strong>Printed on A4</strong>
    Lined, a quarter page each.
  </p>

  <svg class="scene" viewBox="-16 -4 474 318" aria-hidden="true" focusable="false">
    <!-- The printed sheet, 210 x 297 mm, a little askew, a pencil resting on its blank foot. -->
    <g transform="rotate(-2.2 105 152)">
      <g transform="scale({MM_PER_PT})">
        {@render page(printed, 'lined', PAPER_HAND)}
      </g>
      <g class="tool" transform="translate(34 280) rotate(-11)">{@render pencil()}</g>
    </g>

    <!-- The tablet, true to scale beside it, its stylus clipped to the edge. -->
    <g transform="translate({TAB.x} {TAB.y}) rotate(1.8 {TAB.w / 2} {TAB.h / 2})">
      {@render tablet()}
    </g>
  </svg>

  <!--
    Narrow screens: the camera moves in rather than the desk shrinking. The same objects at about
    2.6 px per mm, the sheet's corner and handwriting in frame, the tablet's corner resting on it,
    everything running off the screen edges. One unit is still 1 mm.
  -->
  <svg class="closeup" viewBox="0 0 {CLOSE.w} {CLOSE.h}" aria-hidden="true" focusable="false">
    <g transform="translate({CLOSE.sheet.x} {CLOSE.sheet.y}) rotate(-2.2)">
      <g transform="scale({MM_PER_PT})">
        {@render page(printed, 'lined', PAPER_HAND)}
      </g>
    </g>
    <g class="tool" transform="translate({CLOSE.pencil.tip.x} {CLOSE.pencil.tip.y}) rotate({CLOSE.pencil.r}) translate(-170 -3.5)">
      {@render pencil()}
    </g>
    <g transform="translate({CLOSE.tab.x} {CLOSE.tab.y}) rotate(1.8 {TAB.w / 2} {TAB.h / 2})">
      {@render tablet()}
    </g>
  </svg>

  <p class="note tablet-note">
    <strong>On an 11-inch tablet</strong>
    Grid, half a page each.
  </p>
</div>

<style>
  /* VariantFinal's .split: the heading in its own column, the line beside it. */
  .head {
    display: grid;
    grid-template-columns: 17rem minmax(0, 1fr);
    gap: 16px 48px;
    align-items: baseline;
  }
  h2 {
    margin: 0;
    font: 500 30px/1.2 var(--font-display);
    letter-spacing: -0.01em;
  }
  .line {
    max-width: 34rem;
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--muted);
  }

  /* The desk takes the full content width: note, scene, note. */
  .desk {
    --frame: color-mix(in srgb, var(--ink) 55%, transparent);
    display: grid;
    grid-template-columns: 11.5rem minmax(0, 1fr) 11.5rem;
    gap: 0 24px;
    align-items: start;
    margin-top: 48px;
  }
  .scene {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }

  .note {
    margin: 0;
    font: italic 400 15px/1.5 var(--font-display);
    color: var(--ink-2);
  }
  .note strong {
    display: block;
    margin-bottom: 4px;
    font: italic 500 18px/1.3 var(--font-display);
    color: var(--ink);
  }
  /* Level with each page's first Working Space, a dashed leader reaching toward it. */
  .paper-note {
    margin-top: 120px;
    text-align: right;
  }
  .tablet-note {
    margin-top: 140px;
  }
  .note::after {
    content: '';
    display: block;
    width: 48px;
    margin-top: 12px;
    border-top: 1px dashed color-mix(in srgb, var(--control) 80%, transparent);
  }
  .paper-note::after {
    margin-left: auto;
  }

  /* Scene drawing: everything is a line frame; strokes stay hairline at any scale. */
  .scene :global(*) {
    vector-effect: non-scaling-stroke;
  }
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
  .body {
    fill: var(--surface);
    stroke: var(--frame);
    stroke-width: 1.5;
  }
  .glass {
    fill: none;
    stroke: var(--line-strong);
    stroke-width: 1;
  }
  .tool path {
    fill: var(--paper);
    stroke: var(--frame);
    stroke-width: 1.25;
    stroke-linejoin: round;
  }
  .tool .facet {
    fill: none;
    stroke: color-mix(in srgb, var(--ink) 25%, transparent);
    stroke-width: 1;
  }
  .tool .lead {
    fill: var(--ink-2);
  }

  .closeup {
    display: none;
  }

  /*
    Narrow: the close-up. The desk runs past the page padding to the screen edges, the SVG is drawn
    at a fixed mm scale (--u px per mm) and cropped by the frame, and the notes sit in the free desk
    above, each placed in mm beside the object it names.
  */
  @media (max-width: 52rem) {
    .head {
      grid-template-columns: 1fr;
      gap: 12px;
    }
    .desk {
      --bleed: 32px;
      --u: clamp(2.5px, 100vw / 150, 3px);
      display: block;
      position: relative;
      height: calc(var(--close-h) * var(--u));
      margin: 24px calc(-1 * var(--bleed)) 0;
      overflow: clip;
    }
    .scene {
      display: none;
    }
    .closeup {
      display: block;
      width: calc(var(--close-w) * var(--u));
      height: calc(var(--close-h) * var(--u));
      overflow: visible;
      mask-image: linear-gradient(to bottom, #000 calc(100% - var(--close-fade) * var(--u)), transparent);
    }
    .closeup :global(*) {
      vector-effect: non-scaling-stroke;
    }
    .note {
      position: absolute;
      margin: 0;
      font-size: 14px;
    }
    .note strong {
      margin-bottom: 2px;
      font-size: 16px;
    }
    /* Beside the tablet's corner, its tick running on to the bezel. */
    .tablet-note {
      top: calc(var(--tab-note-top) * var(--u));
      right: calc(100% - var(--tab-note-right) * var(--u));
      width: 13rem;
      text-align: right;
    }
    .tablet-note::after {
      margin-left: auto;
      margin-right: calc(-1 * var(--tick-reach) * var(--u));
      width: calc(32px + var(--tick-reach) * var(--u));
      margin-top: 8px;
    }
    /* Above the sheet's corner, in line with its text, the tick dropping toward the lines. */
    .paper-note {
      top: calc(var(--paper-note-top) * var(--u));
      left: calc(var(--paper-note-left) * var(--u));
      text-align: left;
    }
    .paper-note::after {
      margin-left: 0;
      width: 32px;
      margin-top: 8px;
    }
  }
  @media (max-width: 40rem) {
    h2 {
      font-size: 26px;
    }
    .desk {
      --bleed: 20px;
    }
  }
</style>
