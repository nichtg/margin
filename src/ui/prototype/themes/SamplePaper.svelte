<script lang="ts" module>
  // The mock papers a rule set can preview on (Q31b): the built-in sample, three stand-ins for the student's own PDFs,
  // and one whose labels ("1.", "2.") this rule set doesn't match. "Finds N questions · M sub-parts" counts from these.
  interface Part {
    p: string;
    lines: number[];
  }
  interface Q {
    n: number;
    lines: number[];
    parts: Part[];
  }
  export type PaperKind = 'sample' | 'six' | 'five' | 'four' | 'unmatched';
  type Pages = { 1: Q[]; 2: Q[] };
  const P = (p: string, ...lines: number[]): Part => ({ p, lines });

  export const PAPERS: Record<PaperKind, Pages> = {
    sample: {
      1: [
        { n: 1, lines: [94, 88, 52], parts: [P('(a)', 70), P('(b)', 82, 40)] },
        { n: 2, lines: [90, 76, 84, 30], parts: [] },
        { n: 3, lines: [86, 60], parts: [P('(a)', 64), P('(b)', 58), P('(c)', 72, 36)] },
      ],
      2: [
        { n: 4, lines: [92, 80, 66], parts: [P('(a)', 74, 50), P('(b)', 62)] },
        { n: 5, lines: [88, 94, 46], parts: [] },
      ],
    },
    six: {
      1: [
        { n: 1, lines: [92, 70], parts: [P('(a)', 66), P('(b)', 80, 40)] },
        { n: 2, lines: [88, 60], parts: [P('(a)', 70), P('(b)', 54)] },
        { n: 3, lines: [94, 82, 50], parts: [] },
      ],
      2: [
        { n: 4, lines: [90, 64], parts: [P('(a)', 72, 30), P('(b)', 60)] },
        { n: 5, lines: [86, 92, 40], parts: [] },
        { n: 6, lines: [80, 50], parts: [P('(a)', 66), P('(b)', 58), P('(c)', 48)] },
      ],
    },
    five: {
      1: [
        { n: 1, lines: [88, 60], parts: [P('(a)', 70), P('(b)', 64)] },
        { n: 2, lines: [92, 80], parts: [] },
        { n: 3, lines: [86, 50], parts: [P('(a)', 60), P('(b)', 72), P('(c)', 44)] },
      ],
      2: [
        { n: 4, lines: [90, 82, 44], parts: [P('(a)', 66), P('(b)', 50), P('(c)', 58)] },
        { n: 5, lines: [84, 60, 72], parts: [] },
      ],
    },
    four: {
      1: [
        { n: 1, lines: [90, 84, 60], parts: [P('(a)', 70), P('(b)', 62, 30), P('(c)', 56)] },
        { n: 2, lines: [88, 72], parts: [P('(a)', 76), P('(b)', 48)] },
      ],
      2: [
        { n: 3, lines: [94, 90, 86, 40], parts: [] },
        { n: 4, lines: [82, 66], parts: [P('(a)', 64, 38), P('(b)', 52)] },
      ],
    },
    unmatched: {
      1: [
        { n: 1, lines: [92, 86, 60], parts: [] },
        { n: 2, lines: [88, 74, 90, 36], parts: [] },
        { n: 3, lines: [84, 62], parts: [] },
      ],
      2: [
        { n: 4, lines: [90, 80, 54], parts: [] },
        { n: 5, lines: [86, 92, 44], parts: [] },
      ],
    },
  };

  // What the rule set finds on a paper: no questions on the one whose labels it doesn't match.
  export function finds(kind: PaperKind): { questions: number; parts: number } {
    if (kind === 'unmatched') return { questions: 0, parts: 0 };
    const qs = [...PAPERS[kind][1], ...PAPERS[kind][2]];
    return { questions: qs.length, parts: qs.reduce((n, q) => n + q.parts.length, 0) };
  }
</script>

<script lang="ts">
  // PROTOTYPE, throwaway: a synthetic paper with what the rule set finds drawn over it.
  // Question boxes, sub-part boxes and the ignore zone bands, which can be dragged.
  import { tooltip } from './tooltip';

  interface Props {
    page?: 1 | 2;
    subparts?: boolean;
    top?: number;
    bottom?: number;
    kind?: PaperKind;
    // The running header's two sides.
    hdr?: [string, string];
  }
  let {
    page = 1,
    subparts = true,
    top = $bindable(9),
    bottom = $bindable(7),
    kind = 'sample',
    hdr = ['CS0000 Sample examination', 'Semester 1'],
  }: Props = $props();

  const content = $derived(PAPERS[kind]);
  const matched = $derived(kind !== 'unmatched');

  // Text-style arrows: without the variation selector, some fonts draw them as coloured emoji.
  const arrows = String.fromCharCode(0x2191, 0xfe0e, 0x20, 0x2193, 0xfe0e);

  let el: HTMLElement;
  // Arrow keys move a band half a percent at a time, the same step as dragging.
  function nudge(which: 'top' | 'bottom') {
    return (e: KeyboardEvent) => {
      const d = e.key === 'ArrowDown' ? 0.5 : e.key === 'ArrowUp' ? -0.5 : 0;
      if (!d) return;
      e.preventDefault();
      if (which === 'top') top = Math.min(30, Math.max(2, top + d));
      else bottom = Math.min(30, Math.max(2, bottom - d));
    };
  }
  function drag(which: 'top' | 'bottom') {
    return (e: PointerEvent) => {
      const h = el.getBoundingClientRect();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      const move = (m: PointerEvent) => {
        const pct = ((m.clientY - h.top) / h.height) * 100;
        const v = Math.round(Math.min(30, Math.max(2, which === 'top' ? pct : 100 - pct)) * 2) / 2;
        if (which === 'top') top = v;
        else bottom = v;
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    };
  }
</script>

<div class="frame">
<div class="page" bind:this={el}>
  <div class="hdr" aria-hidden="true"><span>{hdr[0]}</span><span>{hdr[1]}</span></div>
  <div class="body" aria-hidden="true">
    {#if page === 1}
      <div class="title">Instructions: answer all questions. Write in the space provided.</div>
    {/if}
    {#each content[page] as q (q.n)}
      <div class="q" class:found={matched}>
        {#if matched}<span class="tag">Q{q.n}</span>{/if}
        <div class="qlabel">{matched ? `Question ${q.n}` : `${q.n}.`}</div>
        {#each q.lines as w, j (j)}<div class="txt" style:width="{w}%"></div>{/each}
        {#each q.parts as part (part.p)}
          <div class="part" class:boxed={subparts}>
            <span class="plabel">{part.p}</span>
            <div class="plines">
              {#each part.lines as w, j (j)}<div class="txt" style:width="{w}%"></div>{/each}
            </div>
          </div>
        {/each}
      </div>
    {/each}
    {#if page === 2}
      <div class="end">End of paper</div>
    {/if}
  </div>
  <div class="ftr" aria-hidden="true">Page {page} of 2</div>

  <div class="zone top" style:height="{top}%">
    <span class="zlabel">Ignored · {top}%</span>
    <button
      class="grip"
      aria-label="Top ignore zone, {top}%"
      use:tooltip={{ text: 'Drag to resize the top ignore zone', keys: arrows }}
      onpointerdown={drag('top')}
      onkeydown={nudge('top')}
    ></button>
  </div>
  <div class="zone bottom" style:height="{bottom}%">
    <span class="zlabel">Ignored · {bottom}%</span>
    <button
      class="grip"
      aria-label="Bottom ignore zone, {bottom}%"
      use:tooltip={{ text: 'Drag to resize the bottom ignore zone', keys: arrows }}
      onpointerdown={drag('bottom')}
      onkeydown={nudge('bottom')}
    ></button>
  </div>
</div>
</div>

<style>
  .frame {
    container-type: inline-size;
  }
  .page {
    position: relative;
    aspect-ratio: 1 / 1.414;
    background: var(--paper);
    color: #2a2620;
    border-radius: 4px;
    box-shadow: var(--e2), 0 0 0 1px rgb(60 45 20 / 0.06);
    overflow: hidden;
    font-family: Georgia, serif;
    font-size: 2.3cqi;
    user-select: none;
  }
  .hdr,
  .ftr {
    position: absolute;
    left: 9%;
    right: 9%;
    display: flex;
    justify-content: space-between;
    color: #6b6457;
    font-size: 1.8cqi;
  }
  .hdr {
    top: 4%;
  }
  .ftr {
    bottom: 3%;
    justify-content: center;
  }
  .body {
    padding: 16% 9% 0;
  }
  .title {
    font-style: italic;
    margin-bottom: 4cqi;
    color: #4a443a;
  }
  .q {
    position: relative;
    padding: 1.6cqi 2cqi;
    margin: 0 -2cqi 3.2cqi;
    border-radius: 1cqi;
  }
  /* A thin graphite outline and no fill: yellow is kept for the selected question in the editor. */
  .q.found {
    outline: 1px solid var(--accent);
  }
  .tag {
    position: absolute;
    top: 0;
    right: 0;
    transform: translateY(-50%);
    margin-right: 2cqi;
    padding: 0.5cqi 1.4cqi;
    background: var(--accent);
    color: var(--accent-ink);
    border-radius: 999px;
    font: 600 max(9px, 1.7cqi) / 1.2 var(--font-ui);
  }
  .qlabel {
    font-weight: 700;
    margin-bottom: 1cqi;
  }
  .txt {
    height: 1cqi;
    background: #d6d0c4;
    border-radius: 1cqi;
    margin: 1cqi 0;
  }
  .part {
    display: flex;
    gap: 1.6cqi;
    align-items: flex-start;
    margin: 1.2cqi 0 0 2cqi;
    padding: 0.6cqi 1.2cqi;
    border-radius: 0.8cqi;
    outline: 1.5px dashed transparent;
  }
  .part.boxed {
    outline-color: color-mix(in srgb, var(--accent) 55%, transparent);
  }
  .plabel {
    line-height: 1.6;
  }
  .plines {
    flex: 1;
  }
  .end {
    text-align: center;
    font-weight: 700;
    letter-spacing: 0.1em;
    margin-top: 6cqi;
    font-size: 1.8cqi;
    text-transform: uppercase;
    color: #4a443a;
  }
  .zone {
    position: absolute;
    left: 0;
    right: 0;
    background: repeating-linear-gradient(135deg, rgb(60 45 20 / 0.06) 0 6px, rgb(60 45 20 / 0.12) 6px 12px);
  }
  .zone.top {
    top: 0;
    border-bottom: 1.5px solid var(--control);
  }
  .zone.bottom {
    bottom: 0;
    border-top: 1.5px solid var(--control);
  }
  /* Just right of the grip, in the gap between the running header's two sides, so it never covers their text. */
  .zlabel {
    position: absolute;
    left: calc(50% + 32px);
    padding: 2px 8px;
    background: var(--raised);
    border-radius: 999px;
    box-shadow: var(--e1);
    color: var(--muted);
    font: 500 max(10px, 1.6cqi) / 1.3 var(--font-ui);
  }
  .top .zlabel {
    bottom: 6px;
  }
  .bottom .zlabel {
    top: 6px;
  }
  .grip {
    position: absolute;
    left: 50%;
    width: 44px;
    height: 16px;
    margin-left: -22px;
    padding: 0;
    border: 1px solid var(--control);
    border-radius: 999px;
    background: var(--raised) repeating-linear-gradient(to right, transparent 0 15px, var(--control) 15px 16px, transparent 16px 19px, var(--control) 19px 20px, transparent 20px 23px, var(--control) 23px 24px, transparent 24px) center / 100% 8px no-repeat;
    box-shadow: var(--e1);
    cursor: ns-resize;
    touch-action: none;
    transition:
      border-color var(--fast),
      box-shadow var(--fast);
  }
  .grip:hover {
    border-color: var(--ink);
    box-shadow: var(--e2);
  }
  .top .grip {
    bottom: -9px;
  }
  .bottom .grip {
    top: -9px;
  }
</style>
