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

  // Narrow screens pan across the desk: the strip scrolls sideways between two stops.
  let strip = $state<HTMLDivElement>();
  let stops = $state<HTMLSpanElement[]>([]);
  let at = $state(0);
  let panning = $state(false);

  $effect(() => {
    const mq = matchMedia('(max-width: 40rem)');
    const sync = () => (panning = mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  });

  /** Where the strip's scrollLeft sits when stop `i` is in view: the sheet from its left, the tablet centred. */
  function stopLeft(i: number): number {
    if (!strip || !stops[i]) return 0;
    const s = stops[i];
    const left = i === 0 ? s.offsetLeft : s.offsetLeft + s.offsetWidth / 2 - strip.clientWidth / 2;
    return Math.max(0, Math.min(left, strip.scrollWidth - strip.clientWidth));
  }

  function onScroll() {
    if (!strip) return;
    const x = strip.scrollLeft;
    at = Math.abs(x - stopLeft(0)) <= Math.abs(x - stopLeft(1)) ? 0 : 1;
  }

  function go(i: number) {
    if (!strip) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.scrollTo({ left: stopLeft(i), behavior: still ? 'auto' : 'smooth' });
  }
</script>

<header class="head">
  <h2 id="in-use-title" use:reveal>Ready to write on</h2>
  <p class="line" use:reveal={1}>Print it, or open it on a tablet. You choose how much room each question gets, and how it’s ruled.</p>
</header>

<div class="desk" use:reveal={2}>
  <!-- Wide: strip and track vanish (display: contents) and the notes and scene are the desk's own grid.
       Narrow: the track is the whole desk at a readable scale, notes laid on it beside their objects. -->
  <!-- A scrolling region must take keyboard focus so arrow keys can pan it. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    class="strip"
    bind:this={strip}
    onscroll={onScroll}
    onkeydown={(e) => panning && e.key.startsWith('Arrow') && e.stopPropagation()}
    tabindex={panning ? 0 : undefined}
    role={panning ? 'region' : undefined}
    aria-label={panning ? 'The desk: a printed sheet and a tablet' : undefined}
  >
  <div class="track">
  <span class="stop sheet-stop" bind:this={stops[0]}></span>
  <span class="stop tablet-stop" bind:this={stops[1]}></span>
  <p class="note paper-note">
    <strong>Printed on A4</strong>
    Lined, a quarter page each.
  </p>

  <svg class="scene" viewBox="-16 -4 474 318" aria-hidden="true" focusable="false">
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
    <strong>On an 11-inch tablet</strong>
    Grid, half a page each.
  </p>
  </div>
  </div>

  <div class="pager">
    <span class="hint" aria-hidden="true">Swipe across the desk</span>
    <span class="dots">
      {#each ['Show the printed sheet', 'Show the tablet'] as label, i (i)}
        <button type="button" class="dot" aria-label={label} aria-current={at === i ? 'true' : undefined} onclick={() => go(i)}></button>
      {/each}
    </span>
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

  /* Wide: only the desk's own grid; the narrow-screen parts are absent. */
  .strip,
  .track {
    display: contents;
  }
  .stop,
  .pager {
    display: none;
  }

  /*
    Narrow: the scene keeps its composition and the notes move onto the desk itself, each in the free
    space above its object with a dashed tick dropping to it. Positions are in scene units: the viewBox
    is 474 x 318 from (-16, -4), so x mm sits at (x + 16) / 474 of the track's width.
  */
  @media (max-width: 52rem) {
    .head {
      grid-template-columns: 1fr;
      gap: 12px;
    }
    .desk {
      display: block;
      margin-top: 32px;
    }
    .strip {
      display: block;
    }
    .track {
      --band: 72px;
      display: block;
      position: relative;
      padding-top: var(--band);
    }
    .note {
      position: absolute;
      top: 0;
      width: max-content;
      max-width: 13rem;
      margin: 0;
      text-align: left;
    }
    .paper-note {
      left: calc(100% * 36 / 474);
    }
    /* The tablet stands 26 mm lower than the sheet, so its note does too. */
    .tablet-note {
      left: calc(100% * 266 / 474);
      top: calc(var(--band) + 100% * 30 / 474 - 74px);
    }
    .note::after {
      width: 0;
      height: 14px;
      margin: 8px 0 0 2px;
      border-top: 0;
      border-left: 1px dashed color-mix(in srgb, var(--control) 80%, transparent);
    }
    .paper-note::after {
      margin-left: 2px;
    }
  }

  /* Phone: pan. The track is 760px, about 2x the screen, so the page reads; the strip bleeds to the screen edges. */
  @media (max-width: 40rem) {
    h2 {
      font-size: 26px;
    }
    .note {
      font-size: 14px;
    }
    .note strong {
      font-size: 16px;
    }
    .strip {
      --bleed: 20px;
      margin-inline: calc(-1 * var(--bleed));
      overflow-x: auto;
      overflow-y: hidden;
      overscroll-behavior-x: contain;
      scroll-snap-type: x mandatory;
      scrollbar-width: none;
    }
    .strip::-webkit-scrollbar {
      display: none;
    }
    .strip:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: -2px;
    }
    .track {
      width: 760px;
    }
    /* Snap stops: the sheet from just inside its left edge (the tablet's edge peeks in at the right), and the tablet centred. */
    .stop {
      display: block;
      position: absolute;
      top: 0;
      height: 1px;
    }
    .sheet-stop {
      left: calc(100% * 21 / 474);
      width: 1px;
      scroll-snap-align: start;
    }
    .tablet-stop {
      left: calc(100% * 254 / 474);
      width: calc(100% * 192 / 474);
      scroll-snap-align: center;
    }
    .pager {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-top: 4px;
    }
    .hint {
      font: italic 14px/1.4 var(--font-display);
      color: var(--muted);
    }
    .dots {
      display: flex;
      margin-right: -14px;
    }
    .dot {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      min-height: 0;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: none;
      box-shadow: none;
      cursor: pointer;
      transition: none;
    }
    /* Flat Desk Rule: no fill, sink or lift from the global button. */
    .dot:hover,
    .dot:active {
      background: none;
      box-shadow: none;
      transform: none;
    }
    .dot::before {
      content: '';
      width: 8px;
      height: 8px;
      border-radius: 50%;
      border: 1px solid var(--frame);
      box-sizing: border-box;
    }
    .dot[aria-current='true']::before {
      background: var(--ink);
      border-color: var(--ink);
    }
    .dot:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: -6px;
      border-radius: 50%;
    }
  }
</style>
