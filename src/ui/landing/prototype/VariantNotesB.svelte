<!--
  PROTOTYPE, throwaway. Variant "notes": the feature claims become numbered margin notes on the
  hero's worksheet page, joined to what they describe by leader lines. Flat throughout.
-->
<script lang="ts">
  import { onMount } from 'svelte';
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

  type Mode = 'source' | 'worksheet';
  const leaders: { d: (m: Mode) => string; only?: Mode }[] = [
    { d: () => `M ${PW + 26} ${NOTE_Y[0]} H ${NX - 12}` },
    { d: (m) => `M 144 ${S + labelY[m]} H ${PW + 18} L ${PW + 44} ${NOTE_Y[1]} H ${NX - 12}` },
    { d: () => `M ${PW - 17} ${NOTE_Y[2]} H ${NX - 12}`, only: 'worksheet' },
    { d: () => `M ${PW + 6} ${NOTE_Y[3]} H ${NX - 12}` },
  ];

  // Numbered marks on the page itself: desk position (x, y) and, for the cropped phone view, (xm, ym).
  const marks: { n: number; x: number; y: (m: Mode) => number; xm: number; ym?: number; only?: Mode }[] = [
    { n: 1, x: PW + 14, y: () => -14, xm: 270 },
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
      <a class="btn small" href={TOOL}>Open Margin</a>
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
          {#each leaders as l, i (i)}
            <path class:only={l.only && l.only !== mode} style:d={`path("${l.d(mode)}")`} vector-effect="non-scaling-stroke" />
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
          <span class="caption" aria-hidden="true">tutorial-3.pdf, page 1 <span class="pin inline">4</span></span>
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
        <ol class="ruled">
          {#each steps as s, i (s.title)}
            <li use:reveal={i + 1}>
              <span class="n" aria-hidden="true">{i + 1}</span>
              <strong>{s.title}{#if s.optional}<span class="opt">optional</span>{/if}</strong>
              <span class="what">{s.body}</span>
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
            <details>
              <summary>{f.q}<Icon name="chevron-down" size={18} /></summary>
              <p>{f.a}</p>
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
        <span class="sep" aria-hidden="true">·</span>
        <span>We never see your PDFs.</span>
      </footer>
    </div>
  </main>
</div>

<style>
  /* Flat Desk Rule: nothing casts a shadow at rest; the top highlight on the primary button stays. */
  .landing :global(.btn) {
    box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.14);
  }
  .landing {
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
    color: var(--accent-ink);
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
    margin-right: -10px;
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

  /* How it works: a ruled pad, the step number left of the margin rule */
  .ruled {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--line-strong);
    background: linear-gradient(to right, transparent 55px, var(--margin-rule) 55px, var(--margin-rule) 56px, transparent 56px);
  }
  .ruled li {
    display: grid;
    grid-template-columns: 56px 9rem minmax(0, 1fr);
    align-items: baseline;
    padding: 18px 0 14px;
    border-bottom: 1px solid var(--line);
  }
  .ruled .n {
    font: italic 500 20px/1 var(--font-display);
    color: var(--muted);
    padding-left: 18px;
  }
  .ruled strong {
    padding-left: 20px;
    font: 500 20px/1.3 var(--font-display);
    color: var(--ink);
  }
  .opt {
    display: block;
    font: italic 400 14px/1.4 var(--font-display);
    color: var(--muted);
  }
  .what {
    font-size: 15px;
    line-height: 1.5;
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
  details[open] summary :global(.icon) {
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
    footer .sep {
      display: none;
    }
    footer {
      flex-direction: column;
      align-items: center;
    }
    h2 {
      font-size: 26px;
    }
    .ruled li {
      grid-template-columns: 44px minmax(0, 1fr);
      row-gap: 4px;
    }
    .ruled {
      background: linear-gradient(to right, transparent 43px, var(--margin-rule) 43px, var(--margin-rule) 44px, transparent 44px);
    }
    .ruled .n {
      padding-left: 12px;
    }
    .ruled strong {
      padding-left: 16px;
    }
    .ruled .what {
      grid-column: 2;
      padding-left: 16px;
    }
    .opt {
      display: inline;
      margin-left: 8px;
    }
    .seg {
      flex: 1;
    }
    .seg button {
      height: 44px;
      padding: 0 12px;
    }
  }
</style>
