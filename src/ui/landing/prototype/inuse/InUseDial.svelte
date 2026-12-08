<!--
  PROTOTYPE, throwaway. "Live space picker": the Working Space options are the interface. Two
  segmented controls (amount, style) drive the first two A4 pages of a worksheet, laid out with
  renderWorksheet's own rules (PAGE_MARGIN, the amount fractions, new page when the space won't
  fit, own page fills the rest), so the page count and reflow are what Margin would really make.
  Flat Desk Rule: line frames, no shadows, no hover lift.
-->
<script lang="ts">
  import { crossfade } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { blockHeight, paper } from '../../paper';
  import PaperLines from '../../PaperLines.svelte';
  import { reveal } from '../../reveal';

  type Amount = 'quarter' | 'half' | 'full' | 'page';
  type Style = 'blank' | 'lined' | 'grid';
  const amounts: { value: Amount; text: string }[] = [
    { value: 'quarter', text: '¼ page' },
    { value: 'half', text: '½ page' },
    { value: 'full', text: '1 page' },
    { value: 'page', text: 'Own page' },
  ];
  const styles: { value: Style; text: string }[] = [
    { value: 'blank', text: 'Blank' },
    { value: 'lined', text: 'Lined' },
    { value: 'grid', text: 'Grid' },
  ];

  let amount = $state<Amount>('quarter');
  let style = $state<Style>('lined');

  // renderWorksheet's layout, in PDF points.
  const [PW, PH] = paper.pageSize;
  const M = 36;
  const FRACTION = { quarter: 0.25, half: 0.5, full: 1 };
  type Piece = { key: string; kind: 'q' | 'ws'; block: number; top: number; height: number };

  // The paper's title rides with Question 1, so page 1 never stands empty with only a heading on it.
  const [head, ...questions] = paper.blocks;
  const headHeight = blockHeight(head);
  const blocks = questions.map((b, i) => ({
    height: blockHeight(b) + (i === 0 ? headHeight : 0),
    lines: i === 0 ? [...head.lines, ...b.lines.map((l) => ({ ...l, top: l.top + headHeight }))] : b.lines,
  }));

  function layout(a: Amount): Piece[][] {
    const pages: Piece[][] = [[]];
    let cursor = M;
    const room = a === 'page' ? 0 : Math.min(PH * FRACTION[a], PH - 2 * M);
    const newPage = () => {
      pages.push([]);
      cursor = M;
    };
    const remaining = () => PH - M - cursor;
    const put = (p: Piece) => pages[pages.length - 1].push(p);
    blocks.forEach((b, i) => {
      const own = a === 'page';
      const space = room;
      const h = b.height;
      if (cursor !== M && (own || h + space > remaining())) newPage();
      put({ key: `q${i}`, kind: 'q', block: i, top: cursor, height: h });
      cursor += h;
      if (own) {
        put({ key: `w${i}`, kind: 'ws', block: i, top: cursor, height: PH - M - cursor });
        cursor = PH - M;
      } else if (space > 0) {
        if (space > remaining()) newPage();
        put({ key: `w${i}`, kind: 'ws', block: i, top: cursor, height: space });
        cursor += space;
      }
    });
    return pages;
  }

  const pages = $derived(layout(amount));
  const shown = $derived(pages.slice(0, 2));
  const behind = $derived(Math.min(2, pages.length - 2));
  const amountIndex = $derived(amounts.findIndex((a) => a.value === amount));
  const styleIndex = $derived(styles.findIndex((s) => s.value === style));

  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [send, receive] = crossfade({
    duration: still ? 0 : 520,
    easing: cubicOut,
    fallback: () => ({ duration: still ? 0 : 240, css: (t) => `opacity: ${t}` }),
  });
</script>

<div class="dial">
  <div class="intro">
    <h2 id="in-use-title" use:reveal>Ready to write on</h2>
    <p class="line" use:reveal={1}>Print it, or write on it on your tablet. The room under each question is yours to choose.</p>
  </div>

  <div class="stage">
    <div class="controls" use:reveal={2}>
      <div class="control">
        <span class="cap" id="dial-amount">Working space</span>
        <div class="seg" role="group" aria-labelledby="dial-amount" style:--n={amounts.length} style:--k={amountIndex}>
          <span class="knob" aria-hidden="true"></span>
          {#each amounts as a (a.value)}
            <button type="button" class:on={amount === a.value} aria-pressed={amount === a.value} onclick={() => (amount = a.value)}>{a.text}</button>
          {/each}
        </div>
      </div>
      <div class="control">
        <span class="cap" id="dial-style">Style</span>
        <div class="seg" role="group" aria-labelledby="dial-style" style:--n={styles.length} style:--k={styleIndex}>
          <span class="knob" aria-hidden="true"></span>
          {#each styles as s (s.value)}
            <button type="button" class:on={style === s.value} aria-pressed={style === s.value} onclick={() => (style = s.value)}>{s.text}</button>
          {/each}
        </div>
      </div>
    </div>

    <figure class="spread" use:reveal={3}>
      <div class="pages" style:--w={PW} style:--h={PH}>
        {#each [0, 1] as p (p)}
          <div class="slot">
            {#if p === 1}
              {#each [1, 2] as n (n)}
                <span class="sheet-behind" class:shown={behind >= n} style:--n={n} aria-hidden="true"></span>
              {/each}
            {/if}
            <div class="page {style}" aria-hidden="true">
              {#each shown[p] ?? [] as piece (piece.key)}
                {#if piece.kind === 'q'}
                  <div class="piece q" style:--top={piece.top} style:--tall={piece.height} in:receive={{ key: piece.key }} out:send={{ key: piece.key }}>
                    <PaperLines lines={blocks[piece.block].lines} />
                  </div>
                {:else}
                  <div class="piece ws" style:--top={piece.top} style:--tall={piece.height} in:receive={{ key: piece.key }} out:send={{ key: piece.key }}>
                    {#if piece.block === 0}<span class="hand">f′(x) = 2x − 3</span>{/if}
                  </div>
                {/if}
              {/each}
              <span class="folio">{p + 1}</span>
            </div>
          </div>
        {/each}
      </div>
      <figcaption aria-live="polite">worksheet.pdf, {pages.length} A4 pages</figcaption>
    </figure>
  </div>
</div>

<style>
  /* VariantFinal's .split and h2, copied: its styles are scoped. */
  .dial {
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
  .line {
    margin: 16px 0 0;
    max-width: 17rem;
    font-size: 15px;
    line-height: 1.6;
    color: var(--muted);
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 32px;
    padding-top: 6px;
  }
  .control {
    display: grid;
    gap: 8px;
  }
  .cap {
    font: italic 14px/1.4 var(--font-display);
    color: var(--muted);
  }

  /* VariantFinal's flat segmented control, for n options. */
  .seg {
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--n), 1fr);
    padding: 3px;
    background: var(--sunken);
    border-radius: var(--radius-sm);
  }
  .seg button {
    position: relative;
    z-index: 1;
    height: 34px;
    min-height: 0;
    padding: 0 16px;
    border: 0;
    box-shadow: none;
    border-radius: 7px;
    background: transparent;
    color: var(--muted);
    font: 500 13px/1 var(--font-ui);
    white-space: nowrap;
    cursor: pointer;
    transition: color var(--base);
  }
  .seg button.on {
    color: var(--accent-ink);
  }
  .seg button:active {
    background: transparent;
    box-shadow: none;
    transform: none;
  }
  .seg button:focus-visible {
    outline-offset: -2px;
    box-shadow: inset 0 0 0 4px var(--accent);
  }
  .knob {
    position: absolute;
    top: 3px;
    bottom: 3px;
    left: 3px;
    width: calc((100% - 6px) / var(--n));
    background: var(--accent);
    border-radius: 7px;
    transform: translateX(calc(var(--k) * 100%));
    transition: transform var(--slow) var(--ease-out);
  }
  @media (hover: hover) {
    .seg button:hover:not(:disabled) {
      background: transparent;
      border-color: transparent;
      box-shadow: none;
      transform: none;
      color: var(--ink);
    }
    .seg button.on:hover:not(:disabled) {
      color: var(--accent-ink);
    }
  }

  /* The two pages, true A4, drawn with line frames. */
  .spread {
    margin: 28px 0 0;
  }
  .pages {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 40px;
    padding-right: 14px;
  }
  .slot {
    position: relative;
    isolation: isolate;
  }
  .sheet-behind {
    position: absolute;
    inset: 0;
    border: 1px solid var(--line-strong);
    border-radius: 3px;
    background: var(--paper);
    opacity: 0;
    transform: translate(calc(var(--n) * 7px), calc(var(--n) * -7px));
    z-index: calc(-1 * var(--n));
    transition: opacity var(--base);
  }
  .sheet-behind.shown {
    opacity: 1;
  }
  .page {
    --pt: calc(100cqw / var(--w));
    --ruling: color-mix(in srgb, var(--accent) 26%, transparent);
    position: relative;
    z-index: 1;
    aspect-ratio: var(--w) / var(--h);
    container-type: inline-size;
    overflow: hidden;
    background: var(--paper);
    color: var(--ink);
    font-family: var(--font-display);
    outline: 1px solid var(--line-strong);
    outline-offset: -1px;
    border-radius: 3px;
  }
  .piece {
    position: absolute;
    top: calc(var(--top) * var(--pt));
    height: calc(var(--tall) * var(--pt));
    transition:
      top var(--slow) var(--ease-out),
      height var(--slow) var(--ease-out);
  }
  .q {
    left: 0;
    right: 0;
  }
  /* renderWorksheet rules from the page margin to the page margin. */
  .ws {
    left: calc(36 * var(--pt));
    right: calc(36 * var(--pt));
    box-sizing: border-box;
    border-radius: 2px;
  }
  .blank .ws {
    outline: 1px dashed color-mix(in srgb, var(--line-strong) 80%, transparent);
    outline-offset: -1px;
  }
  .lined .ws {
    background: repeating-linear-gradient(
      to bottom,
      transparent 0 calc(24 * var(--pt) - 1px),
      var(--ruling) calc(24 * var(--pt) - 1px) calc(24 * var(--pt))
    );
  }
  .grid .ws {
    --sq: calc(14.17 * var(--pt));
    background:
      linear-gradient(to bottom, var(--ruling) 1px, transparent 1px) 0 0 / var(--sq) var(--sq),
      linear-gradient(to right, var(--ruling) 1px, transparent 1px) 0 0 / var(--sq) var(--sq);
  }
  .hand {
    position: absolute;
    left: calc(48 * var(--pt));
    top: calc(30 * var(--pt));
    font: italic 400 calc(19 * var(--pt)) / 1 var(--font-display);
    color: var(--ink-2);
    white-space: nowrap;
  }
  .folio {
    position: absolute;
    bottom: calc(14 * var(--pt));
    left: 0;
    right: 0;
    text-align: center;
    font: italic calc(10 * var(--pt)) / 1 var(--font-display);
    color: var(--muted);
  }
  figcaption {
    margin-top: 16px;
    font: italic 14px/1.4 var(--font-display);
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  /* VariantFinal's .split drops to one column here. */
  @media (max-width: 52rem) {
    .dial {
      grid-template-columns: minmax(0, 1fr);
    }
    h2 {
      padding-top: 0;
    }
    .line {
      max-width: 34rem;
      margin-top: 12px;
    }
  }
  /* Narrow: page 1 large, page 2 peeking in from the edge. */
  @media (max-width: 40rem) {
    h2 {
      font-size: 26px;
    }
    .controls {
      display: grid;
      gap: 16px;
      padding-top: 0;
    }
    .seg button {
      height: 44px;
      padding: 0 8px;
    }
    .spread {
      margin-top: 24px;
    }
    .pages {
      grid-template-columns: 78% 78%;
      gap: 20px;
      padding-top: 14px;
      margin-right: -20px;
      overflow: hidden;
      mask-image: linear-gradient(to right, #000 82%, transparent);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .piece,
    .knob,
    .sheet-behind {
      transition: none;
    }
  }
</style>
