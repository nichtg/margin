<!--
  PROTOTYPE, throwaway. Variant "notes": the feature claims become numbered margin notes on the
  hero's worksheet page, joined to what they describe by leader lines. Flat throughout.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import type { Action } from 'svelte/action';
  import Icon from '../../Icon.svelte';
  import EditorDemo from '../EditorDemo.svelte';
  import PaperPage from '../PaperPage.svelte';
  import { paper } from '../paper';
  import { reveal } from '../reveal';

  const TOOL = '/app';

  let mode = $state<'source' | 'worksheet'>('source');
  let looping = $state(true);
  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      mode = 'worksheet';
      return;
    }
    const first = setTimeout(() => looping && (mode = 'worksheet'), 2800);
    const loop = setInterval(() => {
      if (looping) mode = mode === 'source' ? 'worksheet' : 'source';
    }, 5200);
    return () => {
      clearTimeout(first);
      clearInterval(loop);
    };
  });
  function pick(choice: 'source' | 'worksheet') {
    looping = false;
    mode = choice;
  }

  // Page geometry in PDF points, the same sums PaperPage does, so marks land on the page.
  const [PW, PH] = paper.pageSize;
  const worksheetTop = (b: (typeof paper.blocks)[number]) => (b.worksheet.page - 1) * PH + b.worksheet.top;
  const trimmed = Math.min(
    PH,
    36 +
      Math.max(
        ...paper.blocks.map((b) => b.source.bottom),
        ...paper.blocks.filter((b) => b.worksheet.page === 1).map((b) => worksheetTop(b) + b.source.bottom - b.source.top + b.workingSpace),
      ),
  );
  const q1 = paper.blocks[1];
  const label = q1.lines[0];
  const labelY = {
    source: q1.source.top + label.top + label.size / 2,
    worksheet: worksheetTop(q1) + label.top + label.size / 2,
  };
  const wsTop = worksheetTop(q1) + q1.source.bottom - q1.source.top + 4;
  const wsBottom = wsTop + q1.workingSpace - 8;
  const wsMid = (wsTop + wsBottom) / 2;

  // The spread: page on the left, notes in the right margin. Also in points.
  const S = 40; // room above the page for the stacked sheets
  const NX = PW + 64; // where the notes start
  const W = NX + 250;
  const H = S + trimmed + 128;
  const CAPTION_Y = S + trimmed + 34;
  const NOTE_Y = [S - 14, S + labelY.worksheet + 6, S + wsMid, CAPTION_Y];

  // Notes 1 and 4 are about the whole worksheet, so their leaders end in an arrowhead on the page
  // itself (the stack's back corner, the file caption) and their number appears only on the note.
  // Notes 2 and 3 point at one spot, so they keep a numbered mark on the page.
  type Mode = 'source' | 'worksheet';
  const leaders: { d: (m: Mode) => string; only?: Mode; arrow?: boolean }[] = [
    { d: () => `M ${NX - 12} ${NOTE_Y[0]} H ${PW + 44} L ${PW + 16} ${S - 1}`, arrow: true },
    { d: (m) => `M 144 ${S + labelY[m]} H ${PW + 18} L ${PW + 44} ${NOTE_Y[1]} H ${NX - 12}` },
    { d: () => `M ${PW - 17} ${NOTE_Y[2]} H ${NX - 12}`, only: 'worksheet' },
    { d: () => `M ${NX - 12} ${NOTE_Y[3]} H ${PW + 8}`, arrow: true },
  ];

  // Numbered marks on the page itself: desk position (x, y) and, for the cropped phone view, (xm, ym).
  const marks: { n: number; x: number; y: (m: Mode) => number; xm: number; ym?: number; only?: Mode }[] = [
    { n: 2, x: 132, y: (m) => labelY[m], xm: 132 },
    { n: 3, x: PW - 29, y: () => wsMid, xm: 18, ym: wsTop + 40, only: 'worksheet' },
  ];

  const notes = [
    { title: 'A whole batch, one ZIP.', body: 'Up to 100 papers in one go, so a whole semester is one download.' },
    { title: 'Set up once per course, share it with your class.', body: 'A rule set teaches Margin how your school labels questions, and travels as a link.' },
    { title: 'Space under every sub-part.', body: 'Ruled working space under each question and sub-part, ready to print or write on.' },
    { title: 'Never uploaded.', body: 'Margin works on your PDFs right in your browser, so they’re never sent to us.' },
  ];

  const steps = [
    { title: 'Drop', body: 'One paper or a whole folder of PDFs.', optional: false },
    { title: 'Edit', body: 'Fix any question Margin split wrong.', optional: true },
    { title: 'Download', body: 'Print it, or write on it on your tablet.', optional: false },
  ];
  const editorPoints = ['Drag where a question starts or ends', 'Merge or split sub-parts', 'Discard anything that isn’t a question'];
  // Opens and closes a <details> by animating its height, so the answer grows in and fades.
  // The click on <summary> (also fired by Enter and Space) is taken over; native semantics stay.
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const accordion: Action<HTMLDetailsElement> = (details) => {
    const summary = details.querySelector('summary')!;
    const answer = details.querySelector<HTMLElement>('.a')!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let grow: Animation | undefined;
    let fade: Animation | undefined;
    const sync = () => {
      if (!grow) details.dataset.state = details.open ? 'open' : 'closed';
    };
    sync();

    function onClick(e: MouseEvent) {
      if (reduce.matches) {
        details.dataset.state = details.open ? 'closed' : 'open';
        return;
      }
      e.preventDefault();
      const from = details.offsetHeight;
      const fromOpacity = Number(getComputedStyle(answer).opacity);
      grow?.cancel();
      fade?.cancel();
      const opening = details.dataset.state !== 'open';
      details.dataset.state = opening ? 'open' : 'closed';
      details.open = true;
      const borders = details.offsetHeight - details.clientHeight;
      const to = opening ? details.offsetHeight : summary.offsetHeight + borders;
      details.style.overflow = 'hidden';
      grow = details.animate({ height: [`${from}px`, `${to}px`] }, { duration: opening ? 240 : 220, easing: EASE });
      fade = answer.animate(
        { opacity: [opening && fromOpacity === 1 ? 0 : fromOpacity, opening ? 1 : 0] },
        { duration: opening ? 240 : 140, delay: opening ? 40 : 0, easing: EASE, fill: 'both' },
      );
      const mine = grow;
      grow.onfinish = () => {
        if (grow !== mine) return;
        grow = undefined;
        fade?.cancel();
        fade = undefined;
        details.style.overflow = '';
        if (!opening) details.open = false;
      };
    }

    summary.addEventListener('click', onClick);
    details.addEventListener('toggle', sync);
    return {
      destroy() {
        summary.removeEventListener('click', onClick);
        details.removeEventListener('toggle', sync);
      },
    };
  };

  const faq = [
    { q: 'Is it free?', a: 'Yes. Margin is free and open source, and there is no account to make.' },
    {
      q: 'Do my files get uploaded?',
      a: 'No. Your PDFs are never sent to us: Margin works on them right in your browser. The site only counts visits, anonymously and without cookies.',
    },
    {
      q: 'Which papers work?',
      a: 'Papers with numbered question labels, such as “Question 3” or “Q7”. A rule set teaches Margin your school’s format, and you can share it with a link.',
    },
    {
      q: 'What about scanned papers?',
      a: 'Margin can’t read the text on a scan, so it can’t find the questions itself. You can still mark them by hand in the editor.',
    },
  ];
</script>

<div class="landing">
  <header class="nav">
    <a class="brand" href="#top"><span class="mark" aria-hidden="true">M</span>Margin</a>
    <nav aria-label="Main">
      <a href="#features">Features</a>
      <a href="#how">How it works</a>
      <a href="#faq">FAQ</a>
      <a class="btn small nav-cta" href={TOOL}><span class="long">Make a worksheet</span><span class="short" aria-hidden="true">Make one</span></a>
    </nav>
  </header>

  <main>
    <section class="hero" id="top" aria-labelledby="hero-title">
      <div class="copy">
        <h1 id="hero-title" class="rise" style:--i="0">Room to think, under <span class="hl">every&nbsp;question.</span></h1>
        <p class="lede rise" style:--i="1">Margin turns past-year papers and tutorials into worksheets with working space under each question.</p>
        <div class="cta rise" style:--i="2">
          <a class="btn" href={TOOL}>Make a worksheet <Icon name="arrow-right" size={18} /></a>
          <span class="private"><Icon name="lock" size={16} />Free, no account.</span>
        </div>
      </div>

      <div class="spread rise" class:ws={mode === 'worksheet'} style:--i="1" style:--PW={PW} style:--W={W} style:--H={H} style:--S={S} style:--T={trimmed}>
        <div class="frame">
          <div class="pagebox">
            <div class="sheet s2" aria-hidden="true"></div>
            <div class="sheet s1" aria-hidden="true"></div>
            <div class="front"><PaperPage {mode} /></div>
            <span class="bracket" style:--top={wsTop} style:--bottom={wsBottom} aria-hidden="true"></span>
            {#each marks as m (m.n)}
              <span
                class="pin"
                class:only={m.only && m.only !== mode}
                style:--x={m.x}
                style:--y={m.y(mode)}
                style:--xm={m.xm}
                style:--ym={m.ym ?? m.y(mode)}
                aria-hidden="true">{m.n}</span
              >
            {/each}
          </div>
        </div>

        <svg class="leaders" viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false">
          <defs>
            <marker id="notes-arrow" viewBox="0 0 10 10" refX="9.4" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto">
              <path class="head" d="M 0.6 1 L 9.6 5 L 0.6 9 L 2.4 5 Z" />
            </marker>
          </defs>
          {#each leaders as l, i (i)}
            <path
              class:only={l.only && l.only !== mode}
              style:d={`path("${l.d(mode)}")`}
              marker-end={l.arrow ? 'url(#notes-arrow)' : undefined}
              vector-effect="non-scaling-stroke"
            />
          {/each}
        </svg>

        <div class="under">
          <div class="seg" class:right={mode === 'worksheet'} role="group" aria-label="Show the paper as">
            <span class="knob" aria-hidden="true"></span>
            <button type="button" class:on={mode === 'source'} aria-pressed={mode === 'source'} onclick={() => pick('source')}>Source PDF</button>
            <button type="button" class:on={mode === 'worksheet'} aria-pressed={mode === 'worksheet'} onclick={() => pick('worksheet')}
              >Worksheet</button
            >
          </div>
          <span class="caption" aria-hidden="true">tutorial-3.pdf, page 1</span>
        </div>

        <ol id="features" class="notes" aria-label="Features">
          {#each notes as note, i (note.title)}
            <li style:--ny={NOTE_Y[i]}>
              <span class="pin" aria-hidden="true">{i + 1}</span>
              <p><strong>{note.title}</strong> {note.body}</p>
            </li>
          {/each}
        </ol>
      </div>
    </section>

    <div class="body">
      <section id="how" class="how split" aria-labelledby="how-title">
        <h2 id="how-title" use:reveal>How it works</h2>
        <ol class="ruled-list">
          {#each steps as s, i (s.title)}
            <li class="step" use:reveal={i + 1}>
              <span class="n" aria-hidden="true">{i + 1}</span>
              <strong>{s.title}</strong>
              <span class="sbody">{s.body}</span>
              {#if s.optional}<em class="opt">optional</em>{/if}
            </li>
          {/each}
        </ol>
      </section>

      <section id="editor" class="showcase" aria-labelledby="editor-title">
        <div class="scopy" use:reveal>
          <h2 id="editor-title">Margin got a question wrong? Fix the split.</h2>
          <ul>
            {#each editorPoints as p (p)}
              <li>{p}</li>
            {/each}
          </ul>
          <p class="aside">Optional. Margin never changes what’s on the page itself.</p>
        </div>
        <div class="demo-wrap" use:reveal={1}><EditorDemo /></div>
      </section>

      <section id="faq" class="faq split" aria-labelledby="faq-title">
        <h2 id="faq-title" use:reveal>Common questions</h2>
        <div class="qs">
          {#each faq as f (f.q)}
            <details use:accordion>
              <summary>{f.q}<Icon name="chevron-down" size={18} /></summary>
              <p class="a">{f.a}</p>
            </details>
          {/each}
        </div>
      </section>

      <section class="final" aria-labelledby="final-title" use:reveal>
        <h2 id="final-title">Your next paper, with room to think.</h2>
        <a class="btn" href={TOOL}>Make a worksheet <Icon name="arrow-right" size={18} /></a>
      </section>

      <footer>
        <span>Margin</span>
        <span class="sep" aria-hidden="true">·</span>
        <a href="https://github.com/nichtg/margin">Open source on GitHub</a>
      </footer>
    </div>
  </main>
</div>

<style>
  /* Flat Desk Rule: nothing casts a shadow at rest; the top highlight on the primary button stays.
     The rest face is a solid colour (a gradient can't interpolate, so hover used to snap). It swells
     to Bound Black Deep in --base and eases back a little slower, so a flicked pointer reads soft. */
  .landing :global(.btn) {
    background: var(--accent);
    box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.16);
    transition-property: background-color, border-color, box-shadow, color, transform;
    transition-duration: 320ms;
    transition-timing-function: cubic-bezier(0.25, 1, 0.5, 1);
  }
  /* The nav's call to action is secondary, so the hero's button stays the one primary action. */
  .landing :global(.btn.nav-cta) {
    background: var(--raised);
    border-color: var(--line-strong);
    color: var(--ink);
    box-shadow: none;
  }
  .nav-cta .short {
    display: none;
  }
  .landing {
    --rule: color-mix(in srgb, var(--accent) 14%, transparent);
    --stitch: 1.5px dashed color-mix(in srgb, var(--control) 55%, transparent);
    --margin-rule: color-mix(in srgb, var(--warn) 30%, transparent);
    max-width: 86rem;
    margin: 0 auto;
    padding: 0 32px 64px;
  }
  .landing ::selection {
    background: color-mix(in srgb, var(--highlight) 55%, transparent);
    color: var(--ink);
  }
  section[id] {
    scroll-margin-top: 88px;
  }
  .nav {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 72px;
    background: color-mix(in srgb, var(--bg) 88%, transparent);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--line);
  }
  .brand {
    height: 44px;
    font: 600 20px/1 var(--font-display);
    color: var(--ink);
    text-decoration: none;
    display: flex;
    gap: 12px;
    align-items: center;
    border-radius: var(--radius-xs);
  }
  .mark {
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    background: var(--accent);
    color: var(--accent-ink);
    border-radius: 4px 9px 9px 4px;
    border-left: 3px solid var(--accent-hover);
    box-sizing: border-box;
    font-size: 17px;
  }
  nav {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  nav a:not(.btn) {
    color: var(--muted);
    text-decoration: none;
    font-size: 14px;
    line-height: 36px;
    padding: 0 12px;
    border-radius: var(--radius-xs);
    transition: color var(--fast);
  }
  nav .btn {
    margin-left: 8px;
    line-height: 1;
  }
  main {
    display: block;
  }

  /* Hero: copy | page | notes */
  .hero {
    --pw: clamp(520px, 43vw - 20px, 600px);
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 56px;
    align-items: start;
    padding: 24px 0 64px;
  }
  .copy {
    padding-top: 72px;
    max-width: 26rem;
  }
  .rise {
    animation: rise var(--slow) var(--ease-out) both;
    animation-delay: calc(var(--i) * 100ms + 80ms);
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(12px);
    }
  }
  h1 {
    font: 500 clamp(40px, 3.7vw, 54px) / 1.08 var(--font-display);
    letter-spacing: -0.01em;
    margin: 0 0 24px;
  }
  .hl {
    font-style: italic;
    padding: 0 2px;
    margin: 0 -2px;
    background: linear-gradient(transparent 60%, var(--highlight) 60%, var(--highlight) 92%, transparent 92%) no-repeat;
    background-size: 0% 100%;
    animation: sweep 800ms var(--ease-out) 900ms forwards;
  }
  @keyframes sweep {
    to {
      background-size: 100% 100%;
    }
  }
  .lede {
    font-size: 18px;
    line-height: 1.6;
    color: var(--muted);
    margin: 0;
  }
  .cta {
    display: flex;
    gap: 16px 24px;
    align-items: center;
    margin-top: 32px;
    flex-wrap: wrap;
  }
  .private {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    color: var(--muted);
  }

  /* The spread is drawn in PDF points: 1pt = --pt. */
  .spread {
    --pt: calc(var(--pw) / var(--PW));
    position: relative;
    width: calc(var(--W) * var(--pt));
    height: calc(var(--H) * var(--pt));
  }
  .frame {
    position: absolute;
    left: 0;
    top: calc(var(--S) * var(--pt));
    width: var(--pw);
  }
  .pagebox {
    --u: calc(100cqw / var(--PW));
    position: relative;
    container-type: inline-size;
  }
  .front {
    position: relative;
    z-index: 2;
  }
  .front :global(.page) {
    box-shadow: none;
    border-radius: 3px;
    outline: 1px solid var(--line-strong);
    outline-offset: -1px;
  }
  .sheet {
    position: absolute;
    inset: 0;
    background: var(--raised);
    border: 1px solid var(--line-strong);
    border-radius: 3px;
  }
  .s1 {
    translate: calc(7 * var(--u)) calc(-7 * var(--u));
  }
  .s2 {
    translate: calc(14 * var(--u)) calc(-14 * var(--u));
    background: var(--surface);
  }
  .pin {
    box-sizing: border-box;
    width: 20px;
    height: 20px;
    display: inline-grid;
    place-items: center;
    flex: none;
    border-radius: 50%;
    border: 1px solid var(--control);
    background: var(--paper);
    color: var(--ink-2);
    font: italic 500 12.5px/1 var(--font-display);
  }
  .pagebox .pin {
    position: absolute;
    z-index: 3;
    left: calc(var(--x) * var(--u));
    top: calc(var(--y) * var(--u));
    translate: -50% -50%;
    transition:
      top var(--slow) var(--ease-out) 70ms,
      opacity var(--base);
  }
  .pin.only,
  .bracket,
  .leaders path.only {
    opacity: 0;
    transition: opacity var(--fast);
  }
  .ws .bracket {
    opacity: 1;
    transition: opacity var(--base) 520ms;
  }
  .bracket {
    position: absolute;
    z-index: 3;
    left: calc((var(--PW) - 32) * var(--u));
    width: calc(6 * var(--u));
    top: calc(var(--top) * var(--u));
    height: calc((var(--bottom) - var(--top)) * var(--u));
    box-sizing: border-box;
    border: 1.5px solid color-mix(in srgb, var(--warn) 55%, transparent);
    border-left: 0;
  }
  .leaders {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
    z-index: 3;
  }
  .leaders path {
    fill: none;
    stroke: color-mix(in srgb, var(--control) 80%, transparent);
    stroke-width: 1;
    stroke-dasharray: 3 3;
    transition:
      d var(--slow) var(--ease-out) 70ms,
      opacity var(--base) 520ms;
  }
  .leaders path.only {
    transition: opacity var(--fast);
  }
  .leaders .head {
    fill: var(--control);
    stroke: none;
  }
  .under {
    position: absolute;
    left: 0;
    width: var(--pw);
    top: calc((var(--S) + var(--T) + 14) * var(--pt));
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
  }
  .caption {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font: italic 14px/1.4 var(--font-display);
    color: var(--muted);
  }

  /* Flat segmented control, the tool's own (no knob shadow). */
  .seg {
    position: relative;
    display: grid;
    grid-template-columns: 1fr 1fr;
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
    width: calc(50% - 3px);
    background: var(--accent);
    border-radius: 7px;
    transition: transform var(--slow) var(--ease-out);
  }
  .seg.right .knob {
    transform: translateX(100%);
  }

  /* Margin notes */
  .notes {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .notes li {
    position: absolute;
    left: calc((var(--PW) + 64) * var(--pt) - 10px);
    right: 0;
    top: calc(var(--ny) * var(--pt) - 10px);
    display: grid;
    grid-template-columns: 20px 1fr;
    gap: 12px;
    align-items: start;
  }
  .notes p {
    margin: -3px 0 0;
    font: italic 400 15px/1.5 var(--font-display);
    color: var(--ink-2);
  }
  .notes strong {
    display: block;
    margin-bottom: 4px;
    font: italic 500 18px/1.3 var(--font-display);
    color: var(--ink);
  }

  /* Body below the hero */
  .body {
    max-width: 72rem;
    margin: 0 auto;
    padding-top: 80px;
    border-top: var(--stitch);
  }
  h2 {
    font: 500 30px/1.2 var(--font-display);
    letter-spacing: -0.01em;
    margin: 0;
  }
  .split {
    display: grid;
    grid-template-columns: 17rem minmax(0, 1fr);
    gap: 32px 48px;
    align-items: start;
  }
  .split h2 {
    padding-top: 12px;
  }

  /* How it works: heading in the left margin, the steps on ruled lines, the number left of the margin rule. */
  .ruled-list {
    position: relative;
    margin: 0;
    padding: 0;
    list-style: none;
    border-top: 1px solid var(--rule);
  }
  /* The pad's margin rule. */
  .ruled-list::before {
    content: '';
    position: absolute;
    left: 47px;
    top: -24px;
    bottom: -24px;
    border-left: 1px solid var(--margin-rule);
  }
  .step {
    display: grid;
    grid-template-columns: 48px 8.5rem 1fr auto;
    align-items: baseline;
    min-height: 64px;
    padding: 20px 0 0;
    box-sizing: border-box;
    border-bottom: 1px solid var(--rule);
    font-size: 15px;
    line-height: 1.5;
  }
  .n {
    padding-right: 14px;
    text-align: right;
    font: italic 500 20px/1 var(--font-display);
    color: var(--ink-2);
  }
  .step strong {
    padding-left: 20px;
    font: 600 18px/1.3 var(--font-display);
    color: var(--ink);
  }
  .sbody {
    color: var(--muted);
  }
  .opt {
    padding-left: 16px;
    font: italic 400 14px/1.5 var(--font-display);
    color: var(--ink-2);
  }

  .showcase {
    display: grid;
    grid-template-columns: 1fr 1.1fr;
    gap: 64px;
    align-items: center;
    margin-top: 112px;
  }
  .scopy h2 {
    margin-bottom: 24px;
  }
  .scopy ul {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--line-strong);
    font-size: 15px;
    line-height: 24px;
  }
  .scopy li {
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
  }
  .aside {
    margin: 16px 0 0;
    font: italic 15px/1.5 var(--font-display);
    color: var(--ink-2);
  }
  .demo-wrap :global(.demo) {
    background: transparent;
    box-shadow: none;
    border: var(--stitch);
  }
  .demo-wrap :global(.page) {
    box-shadow: none;
    border-radius: 3px;
    outline: 1px solid var(--line-strong);
    outline-offset: -1px;
  }
  .demo-wrap :global(.grip),
  .demo-wrap :global(.merged) {
    box-shadow: none;
  }

  .faq {
    margin-top: 112px;
  }
  .qs {
    border-top: 1px solid var(--line-strong);
  }
  details {
    border-bottom: 1px solid var(--line);
  }
  summary {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    min-height: 56px;
    padding: 0 4px;
    font: 500 16px/1.35 var(--font-ui);
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary :global(.icon) {
    flex: none;
    color: var(--muted);
    transition: transform var(--base) var(--ease-out);
  }
  details:global([data-state='open']) summary :global(.icon) {
    transform: rotate(180deg);
  }
  details p {
    margin: 0;
    padding: 0 4px 20px;
    color: var(--ink-2);
    font-size: 15px;
    line-height: 1.6;
    max-width: 38rem;
  }

  .final {
    margin-top: 96px;
    padding: 64px 24px 72px;
    text-align: center;
  }
  .final h2 {
    margin-bottom: 32px;
  }
  footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 4px 12px;
    padding-top: 24px;
    border-top: 1px solid var(--line);
    color: var(--muted);
    font-size: 14px;
    line-height: 24px;
  }
  footer a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    color: var(--ink);
    text-underline-offset: 3px;
    text-decoration-color: var(--line-strong);
    border-radius: 2px;
  }

  @media (hover: hover) {
    .landing :global(.btn:hover:not(:disabled)) {
      background: var(--accent-hover);
      transition-duration: var(--base);
      transition-timing-function: var(--ease-out);
    }
    .landing :global(.btn.nav-cta:hover:not(:disabled)) {
      background: var(--paper);
      border-color: var(--ink-2);
    }
    nav a:not(.btn):hover {
      color: var(--ink);
    }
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
    summary:hover :global(.icon) {
      color: var(--ink);
    }
    footer a:hover {
      text-decoration-color: currentColor;
    }
  }

  /* Medium: copy above, the spread below it, still annotated */
  @media (max-width: 82rem) {
    .hero {
      --pw: min(600px, (100vw - 64px) * 0.65);
      grid-template-columns: 1fr;
      gap: 40px;
      justify-items: center;
    }
    .copy {
      padding-top: 16px;
      max-width: 40rem;
      justify-self: start;
    }
    .copy h1 {
      font-size: clamp(40px, 5vw, 56px);
    }
  }

  /* Narrow: the page cropped to Question 1, numbered marks on it, the notes as a list below */
  @media (max-width: 52rem) {
    .hero {
      gap: 32px;
      padding: 32px 0 56px;
      justify-items: stretch;
    }
    .copy {
      padding-top: 0;
    }
    .spread {
      width: auto;
      height: auto;
      display: flex;
      flex-direction: column;
    }
    .frame {
      position: relative;
      top: 0;
      width: 100%;
      aspect-ratio: 360 / 310;
      overflow: hidden;
      padding-top: calc(100% * 24 / 360);
      box-sizing: border-box;
      mask-image: linear-gradient(to right, #000 80%, transparent), linear-gradient(to bottom, #000 72%, transparent);
      mask-composite: intersect;
    }
    .pagebox {
      width: calc(100% * 595.28 / 360);
    }
    .pagebox .pin {
      left: calc(var(--xm) * var(--u));
      top: calc(var(--ym) * var(--u));
      width: 22px;
      height: 22px;
    }
    .bracket,
    .leaders {
      display: none;
    }
    .under {
      position: static;
      width: auto;
      margin-top: 12px;
      flex-wrap: wrap;
    }
    .caption {
      margin-right: 0;
    }
    .notes {
      margin-top: 28px;
      border-top: 1px solid var(--line-strong);
    }
    .notes li {
      position: static;
      padding: 14px 0;
      border-bottom: 1px solid var(--line);
    }
    .split,
    .showcase {
      grid-template-columns: 1fr;
    }
    .showcase {
      gap: 32px;
    }
    .split h2 {
      padding-top: 0;
    }
  }
  @media (max-width: 40rem) {
    .landing {
      padding: 0 20px 48px;
    }
    .nav {
      height: 64px;
    }
    nav a:not(.btn) {
      display: none;
    }
    .cta .btn {
      width: 100%;
    }
    .lede {
      font-size: 17px;
    }
    .body {
      padding-top: 56px;
    }
    .showcase,
    .faq {
      margin-top: 72px;
    }
    .final {
      margin-top: 48px;
      padding: 48px 0;
    }
    .final .btn {
      width: 100%;
    }
    h2 {
      font-size: 26px;
    }
    .step {
      grid-template-columns: 40px 1fr auto;
      grid-template-areas:
        'n title opt'
        '. body body';
      padding: 16px 0 14px;
    }
    .ruled-list::before {
      left: 39px;
    }
    .n {
      grid-area: n;
      padding-right: 12px;
    }
    .step strong {
      grid-area: title;
      padding-left: 14px;
    }
    .sbody {
      grid-area: body;
      padding-left: 14px;
    }
    .opt {
      grid-area: opt;
    }
    nav .btn {
      min-height: 44px;
      height: 44px;
    }
    .seg {
      flex: 1;
    }
    .seg button {
      height: 44px;
      padding: 0 12px;
    }
  }
  @media (max-width: 23rem) {
    .nav-cta .long {
      display: none;
    }
    .nav-cta .short {
      display: inline;
    }
  }

  /* Reduced motion: the button's colour still eases, but nothing moves. */
  @media (prefers-reduced-motion: reduce) {
    .landing :global(.btn) {
      transition-property: background-color, border-color, color !important;
      transition-duration: 320ms !important;
    }
    @media (hover: hover) {
      .landing :global(.btn:hover:not(:disabled)) {
        transition-duration: var(--base) !important;
        transform: none !important;
      }
    }
  }
</style>
