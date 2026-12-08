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

  // Narrow screens: the same two objects walked down the desk, still 1 unit = 1 mm. The view is
  // 162 mm wide, so on a phone the sheet's type reads (about 2.4 px a mm at 390) and the sheet runs
  // off the right edge, losing only blank margin and the ends of its rules. The tablet, set down
  // over the sheet's lower part and offset right, runs further off the same edge.
  const STACK_W = 162;
  const SHEET_AT = { x: 8, y: 30 };
  const TAB_AT = { x: 52, y: 240 };
  const FADE_FROM = TAB_AT.y + 100;
  const STACK_H = FADE_FROM + 28;
  // Where each Working Space starts, in view units, for the notes' ticks.
  const PAPER_WS_Y = SHEET_AT.y + (printed[1].top + blockHeight(printed[1].block)) * MM_PER_PT;
  const TAB_WS_Y = TAB_AT.y + SCREEN_Y + (onTablet[1].top + blockHeight(onTablet[1].block)) * (SCREEN_W / PAGE_W);
  // The paper's foot, below which the tablet's note has free desk beside it.
  const NOTE_Y = SHEET_AT.y + 301 + 5;
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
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

<header class="head">
  <h2 id="in-use-title" use:reveal>Ready to write on</h2>
  <p class="line" use:reveal={1}>Print it, or open it on a tablet. You choose how much room each question gets, and how it’s ruled.</p>
</header>

<div class="desk" use:reveal={2}>
  <p class="note paper-note">
    <strong>Printed on A4</strong>
    Lined, a quarter page each.
  </p>

  <svg class="scene" viewBox="-16 -4 474 318" aria-hidden="true" focusable="false">

    <!-- The printed sheet, 210 x 297 mm, a little askew, a pencil resting on its blank foot. -->
    <g transform="rotate(-2.2 105 152)">
      <g transform="scale({MM_PER_PT})">
        {@render page(printed, 'lined', ['f(x+h) − f(x) = 2xh + h² − 3h', 'f′(x) = lim (2x + h − 3) = 2x − 3'])}
      </g>
      <g class="tool" transform="translate(34 280) rotate(-11)">
        <path d="M10 0H148L170 3.5 148 7H10Z" />
        <path d="M10 0H4A4 4 0 0 0 0 4V3A4 4 0 0 0 4 7H10" />
        <path d="M17 0V7M13.5 0V7M148 0V7" />
        <path class="facet" d="M17 2.3H148M17 4.7H148" />
        <path class="lead" d="M165 2.4L170 3.5 165 4.6Z" />
      </g>
    </g>

    <!-- The tablet, true to scale beside it, its stylus clipped to the edge. -->
    <g transform="translate({TAB.x} {TAB.y}) rotate(1.8 {TAB.w / 2} {TAB.h / 2})">
      <rect class="body" width={TAB.w} height={TAB.h} rx={TAB.r} />
      <svg x={TAB.bezel} y={SCREEN_Y} width={SCREEN_W} height={SCREEN_H} viewBox="0 0 {PAGE_W} {PAGE_H}">
        {@render page(onTablet, 'grid', ['f(x+h) − f(x) = 2xh + h² − 3h', 'f′(x) = 2x − 3'])}
      </svg>
      <rect class="glass" x={TAB.bezel} y={SCREEN_Y} width={SCREEN_W} height={SCREEN_H} rx="2" />
      <g class="tool" transform="translate({TAB.w + 2.5} 46)">
        <path d="M0 0H8.4V150L5.4 163H3L0 150Z" />
        <path d="M0 150H8.4M0 116H8.4" />
      </g>
    </g>
  </svg>

  <p class="note tablet-note">
    <strong>On a tablet</strong>
    Grid, half a page each.
  </p>
</div>

<!-- Narrow screens: the sheet first, nearly full width; the tablet set down over its foot. -->
<div class="stack" use:reveal={2}>
  <div class="stack-box" style="aspect-ratio: {STACK_W} / {STACK_H}">
  <svg class="stack-scene" viewBox="0 0 {STACK_W} {STACK_H}" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="stack-fade" gradientUnits="userSpaceOnUse" x1="0" y1={FADE_FROM} x2="0" y2={STACK_H}>
        <stop offset="0" stop-color="#fff" />
        <stop offset="1" stop-color="#000" />
      </linearGradient>
      <mask id="stack-fade-mask" maskUnits="userSpaceOnUse" x="-40" y="-40" width={STACK_W + 120} height={STACK_H + 80}>
        <rect x="-40" y="-40" width={STACK_W + 120} height={STACK_H + 80} fill="url(#stack-fade)" />
      </mask>
    </defs>

    <g mask="url(#stack-fade-mask)">
      <g transform="translate({SHEET_AT.x} {SHEET_AT.y}) rotate(-2.2 105 148.5)">
        <g transform="scale({MM_PER_PT})">
          {@render page(printed, 'lined', ['f(x+h) − f(x) = 2xh + h² − 3h', 'f′(x) = lim (2x + h − 3) = 2x − 3'])}
        </g>
        <g class="tool" transform="translate(10 292) rotate(-26)">
          <path d="M10 0H148L170 3.5 148 7H10Z" />
          <path d="M10 0H4A4 4 0 0 0 0 4V3A4 4 0 0 0 4 7H10" />
          <path d="M17 0V7M13.5 0V7M148 0V7" />
          <path class="facet" d="M17 2.3H148M17 4.7H148" />
          <path class="lead" d="M165 2.4L170 3.5 165 4.6Z" />
        </g>
      </g>

      <g transform="translate({TAB_AT.x} {TAB_AT.y}) rotate(1.8 {TAB.w / 2} {TAB.h / 2})">
        <rect class="body" width={TAB.w} height={TAB.h} rx={TAB.r} />
        <svg x={TAB.bezel} y={SCREEN_Y} width={SCREEN_W} height={SCREEN_H} viewBox="0 0 {PAGE_W} {PAGE_H}">
          {@render page(onTablet, 'grid', ['f(x+h) − f(x) = 2xh + h² − 3h', 'f′(x) = 2x − 3'])}
        </svg>
        <rect class="glass" x={TAB.bezel} y={SCREEN_Y} width={SCREEN_W} height={SCREEN_H} rx="2" />
        <g class="tool" transform="translate({TAB.w + 2.5} 46)">
          <path d="M0 0H8.4V150L5.4 163H3L0 150Z" />
          <path d="M0 150H8.4M0 116H8.4" />
        </g>
      </g>
    </g>

    <path class="tick" d="M{STACK_W - 26} 24 L{STACK_W - 38} {PAPER_WS_Y + 4}" />
    <path class="tick" d="M{TAB_AT.x - 3} {NOTE_Y + 24} L{TAB_AT.x + 26} {NOTE_Y + 18}" />
  </svg>

  <p class="note s-paper-note" style="top: 0">
    <strong>Printed on A4</strong>
    Lined, a quarter page each.
  </p>
  <p class="note s-tablet-note" style="top: {pct(NOTE_Y, STACK_H)}; --w: {pct(TAB_AT.x - 3, STACK_W)}">
    <strong>On a tablet</strong>
    Grid, half a page each.
  </p>
  </div>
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

  /* The stacked desk exists only for narrow screens. */
  .stack {
    --frame: color-mix(in srgb, var(--ink) 55%, transparent);
    display: none;
  }

  /* Scene drawing: everything is a line frame; strokes stay hairline at any scale. */
  .scene :global(*),
  .stack-scene :global(*) {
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

  /* VariantFinal's .split drops to one column here. The desk no longer shrinks: it is laid out again,
     walking down the page, with each note in the free space beside its object. */
  @media (max-width: 52rem) {
    .head {
      grid-template-columns: 1fr;
      gap: 12px;
    }
    .desk {
      display: none;
    }
    /* The stack runs out to the screen's edges, so objects past the box are cut there, not at the
       padding, and never widen the page. */
    .stack {
      display: block;
      margin: 28px -32px 0;
      padding-inline: 32px;
      /* Clip only sideways: on very narrow phones the tablet note wraps to a third line that hangs
         below the box, and it must not be cut off. */
      overflow-x: clip;
      overflow-y: visible;
      padding-bottom: 24px;
    }
    /* About phone scale, nudged left so the sheet and the tablet together sit near the centre. */
    .stack-box {
      position: relative;
      left: -3rem;
      max-width: 23rem;
      margin-inline: auto;
    }
    .stack-scene {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .stack .note {
      position: absolute;
      font-size: 14px;
    }
    .stack .note strong {
      font-size: 17px;
      white-space: nowrap;
    }
    .stack .note::after {
      display: none;
    }
    .s-paper-note {
      right: 0;
      width: 52%;
      text-align: right;
    }
    .s-tablet-note {
      left: 0;
      width: var(--w);
    }
    .tick {
      fill: none;
      stroke: color-mix(in srgb, var(--control) 80%, transparent);
      stroke-width: 1;
      stroke-dasharray: 3 3;
    }
  }
  @media (max-width: 40rem) {
    h2 {
      font-size: 26px;
    }
    /* Full bleed: the objects run to the screen's edges and are cut there, not at the padding. */
    .stack {
      margin-inline: -20px;
      padding-inline: 0;
    }
    /* Capped so a wide phone held sideways does not blow the desk up past a screenful. */
    .stack-box {
      left: 0;
      max-width: 26rem;
    }
    .s-paper-note {
      right: 20px;
    }
    .s-tablet-note {
      left: 20px;
      width: calc(var(--w) - 20px);
    }
    .note {
      font-size: 14px;
    }
    .note strong {
      font-size: 16px;
    }
  }
</style>
