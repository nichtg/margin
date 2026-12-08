<!--
  PROTOTYPE, throwaway. "Paper swatches": the Working Space options as a stationery sample strip.
  Four A4 thumbnails stand on one shelf rule, the same question at the top of each, the room under
  it growing left to right (¼ page, ½ page, 1 page, own page) and the ruling changing (blank, lined,
  grid). Each page is laid out in A4 points, as the engine lays out a real Worksheet: ½ page leaves
  no room for the next question, 1 page pushes its space onto the next sheet, own page fills the
  rest of the question's sheet. A margin bracket measures the space, so blank still reads.
  Flat Desk Rule: line frames only, no shadows, no hover.
-->
<script lang="ts">
  import { reveal } from '../../reveal';

  type Ruling = 'blank' | 'lined' | 'grid';
  interface Space {
    top: number;
    bottom: number;
  }
  interface Swatch {
    amount: string;
    ruling: Ruling;
    questions: number[];
    spaces: Space[];
    // 1 page: the question's own sheet peeks out behind the sheet of Working Space.
    behind?: number;
  }

  const W = 595;
  const H = 842;
  const MARGIN = 36;
  const Q_TOP = 44;
  const Q_TALL = 60;
  const GAP = 10;
  const below = (q: number) => q + Q_TALL + GAP;

  const quarter = H * 0.25;
  const half = H * 0.5;
  const q3 = below(Q_TOP) + quarter + GAP * 2;

  const swatches: Swatch[] = [
    {
      amount: '¼ page',
      ruling: 'blank',
      questions: [Q_TOP, q3],
      spaces: [
        { top: below(Q_TOP), bottom: below(Q_TOP) + quarter },
        { top: below(q3), bottom: below(q3) + quarter },
      ],
    },
    {
      amount: '½ page',
      ruling: 'lined',
      questions: [Q_TOP],
      spaces: [{ top: below(Q_TOP), bottom: below(Q_TOP) + half }],
    },
    {
      amount: '1 page',
      ruling: 'grid',
      questions: [],
      spaces: [{ top: MARGIN, bottom: H - MARGIN }],
      behind: Q_TOP,
    },
    {
      amount: 'Own page',
      ruling: 'lined',
      questions: [Q_TOP],
      spaces: [{ top: below(Q_TOP), bottom: H - MARGIN }],
    },
  ];
</script>

{#snippet question(top: number)}
  <span class="q" style:--y={top}>
    <span class="bar label"></span>
    <span class="bar" style:--len={430}></span>
    <span class="bar" style:--len={250}></span>
  </span>
{/snippet}

<div class="swatches split">
  <h2 id="in-use-title" use:reveal>Ready to write on</h2>
  <div class="content">
    <p class="note" use:reveal={1}>Print it, or write straight on a tablet. You pick the room and the ruling.</p>
    <ul class="strip" style:--W={W} style:--H={H} aria-label="Working Space options">
      {#each swatches as s, i (s.amount)}
        <li class="swatch" use:reveal={i + 2}>
          <div class="shelf">
            {#if s.behind !== undefined}
              <div class="sheet back" aria-hidden="true">{@render question(s.behind)}</div>
            {/if}
            <div class="sheet" class:front={s.behind !== undefined} aria-hidden="true">
              {#each s.questions as top (top)}{@render question(top)}{/each}
              {#each s.spaces as sp (sp.top)}
                <span class="ws {s.ruling}" style:--top={sp.top} style:--tall={sp.bottom - sp.top}></span>
                <span class="measure" style:--top={sp.top} style:--tall={sp.bottom - sp.top}></span>
              {/each}
            </div>
          </div>
          <p class="tag">{s.amount}<span class="sep" aria-hidden="true">·</span><span class="ruling">{s.ruling}</span></p>
        </li>
      {/each}
    </ul>
  </div>
</div>

<style>
  /* VariantFinal's .split and h2, copied: its styles are scoped. */
  .split {
    display: grid;
    grid-template-columns: 17rem minmax(0, 1fr);
    gap: 32px 48px;
    align-items: start;
  }
  h2 {
    margin: 0;
    padding-top: 12px;
    font: 500 30px/1.2 var(--font-display);
    letter-spacing: -0.01em;
  }
  .note {
    max-width: 38rem;
    margin: 0;
    padding-top: 16px;
    font-size: 15px;
    line-height: 1.6;
    color: var(--muted);
  }

  .strip {
    --offset-x: 12px;
    --offset-y: 18px;
    --gap: 32px;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    column-gap: var(--gap);
    margin: 36px 0 0;
    padding: 0;
    list-style: none;
  }
  .swatch {
    --rl: calc(var(--gap) / -2);
    --rr: calc(var(--gap) / -2);
    min-width: 0;
  }
  .swatch:first-child {
    --rl: 0px;
  }
  .swatch:last-child {
    --rr: 0px;
  }
  /* The shelf: one rule under every page, run unbroken across the strip like a specimen sheet. */
  .shelf {
    position: relative;
    padding-top: var(--offset-y);
  }
  .shelf::after {
    content: '';
    position: absolute;
    left: var(--rl);
    right: var(--rr);
    bottom: -1px;
    height: 1px;
    background: color-mix(in srgb, var(--ink) 40%, transparent);
  }

  .sheet {
    --pt: calc(100cqw / var(--W));
    position: relative;
    aspect-ratio: var(--W) / var(--H);
    container-type: inline-size;
    overflow: hidden;
    box-sizing: border-box;
    background: var(--paper);
    border: 1px solid var(--line-strong);
    border-bottom: 0;
    border-radius: 3px 3px 0 0;
  }
  .sheet.back {
    position: absolute;
    top: 0;
    left: calc(var(--offset-x) * -1);
    right: var(--offset-x);
    border-bottom: 1px solid var(--line-strong);
    border-radius: 3px;
  }
  .sheet.front {
    z-index: 1;
  }

  /* The question, greeked: a bold label bar and two lines of text, in A4 points. */
  .q {
    position: absolute;
    left: calc(56 * var(--pt));
    right: calc(56 * var(--pt));
    top: calc(var(--y) * var(--pt));
    display: grid;
    gap: calc(10 * var(--pt));
    justify-items: start;
  }
  .bar {
    width: calc(var(--len) * var(--pt));
    height: max(2px, calc(9 * var(--pt)));
    border-radius: 1px;
    background: color-mix(in srgb, var(--ink) 28%, transparent);
  }
  .bar.label {
    --len: 120;
    background: color-mix(in srgb, var(--ink) 72%, transparent);
  }

  .ws {
    --cell: max(5px, calc(22 * var(--pt)));
    --ink-line: color-mix(in srgb, var(--accent) 20%, transparent);
    position: absolute;
    left: calc(56 * var(--pt));
    right: calc(56 * var(--pt));
    top: calc(var(--top) * var(--pt));
    height: calc(var(--tall) * var(--pt));
  }
  .ws.lined {
    background: repeating-linear-gradient(to bottom, transparent 0 calc(var(--cell) - 1px), var(--ink-line) calc(var(--cell) - 1px) var(--cell));
  }
  .ws.grid {
    background:
      repeating-linear-gradient(to bottom, transparent 0 calc(var(--cell) - 1px), var(--ink-line) calc(var(--cell) - 1px) var(--cell)),
      repeating-linear-gradient(to right, transparent 0 calc(var(--cell) - 1px), var(--ink-line) calc(var(--cell) - 1px) var(--cell));
  }
  /* A dimension line in the right margin: how much room, whatever the ruling. */
  .measure {
    position: absolute;
    right: calc(24 * var(--pt));
    top: calc(var(--top) * var(--pt));
    height: calc(var(--tall) * var(--pt));
    width: 4px;
    box-sizing: border-box;
    border: 1px solid color-mix(in srgb, var(--warn) 55%, transparent);
    border-left: 0;
  }

  .tag {
    margin: 12px 0 0;
    font: italic 14px/1.4 var(--font-display);
    color: var(--ink-2);
    white-space: nowrap;
  }
  .sep {
    margin: 0 6px;
    color: var(--muted);
  }
  .ruling {
    color: var(--muted);
  }

  /* VariantFinal's .split drops to one column here. */
  @media (max-width: 52rem) {
    .split {
      grid-template-columns: 1fr;
    }
    h2,
    .note {
      padding-top: 0;
    }
  }
  /* Narrow: two pages to a shelf, two shelves. */
  @media (max-width: 40rem) {
    h2 {
      font-size: 26px;
    }
    .strip {
      --gap: 28px;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      row-gap: 28px;
      margin-top: 24px;
    }
    .swatch:nth-child(odd) {
      --rl: 0px;
      --rr: calc(var(--gap) / -2);
    }
    .swatch:nth-child(even) {
      --rl: calc(var(--gap) / -2);
      --rr: 0px;
    }
  }
</style>
