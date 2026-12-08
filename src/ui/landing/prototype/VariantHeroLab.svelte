<!--
  PROTOTYPE, throwaway. Variant "hero-lab": the notes-b page (margin notes, whole-page brace) with a
  dev-only option picker for four details at the top: the "M" mark's centring, the nav button's
  colour, the hero copy, and the highlighter on "every question". Each choice lives in the URL
  (?mark=&cta=&copy=&hl=) so a link reproduces a combination.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from '../../Icon.svelte';
  import EditorDemo from '../EditorDemo.svelte';
  import PaperPage from '../PaperPage.svelte';
  import { paper } from '../paper';
  import { reveal } from '../reveal';

  const TOOL = '/app';

  // ---- Option picker -------------------------------------------------------------------------
  type Dim = 'mark' | 'cta' | 'copy' | 'hl';
  const dims: { key: Dim; label: string; opts: [string, string][] }[] = [
    { key: 'mark', label: 'mark', opts: [['a', 'centred'], ['b', 'round 2']] },
    {
      key: 'cta',
      label: 'nav button',
      opts: [['a', 'ink outline'], ['b', 'pressed paper'], ['c', 'ribbon wash'], ['d', 'solid on scroll'], ['e', 'round 2']],
    },
    {
      key: 'copy',
      label: 'copy',
      opts: [['a', 'think + write on'], ['b', 'room + tutorials'], ['c', 'no lede'], ['d', 'every q. first'], ['e', 'round 2']],
    },
    { key: 'hl', label: 'highlight', opts: [['a', 'marker'], ['b', 'flat band'], ['c', 'two strokes'], ['d', 'half line']] },
  ];
  const params = new URLSearchParams(location.search);
  const choice = $state(
    Object.fromEntries(
      dims.map((d) => {
        const v = params.get(d.key);
        return [d.key, d.opts.some((o) => o[0] === v) ? v : d.opts[0][0]];
      }),
    ) as Record<Dim, string>,
  );
  function step(d: (typeof dims)[number], by: number) {
    const i = d.opts.findIndex((o) => o[0] === choice[d.key]);
    choice[d.key] = d.opts[(i + by + d.opts.length) % d.opts.length][0];
    const url = new URL(location.href);
    url.searchParams.set(d.key, choice[d.key]);
    history.replaceState(null, '', url);
  }
  const optName = (d: (typeof dims)[number]) => d.opts.find((o) => o[0] === choice[d.key])?.[1];

  // ---- Copy sets: headline before / highlighted / after, then the lede (null: none) ------------
  const copies: Record<string, { pre: string; hl: string; post: string; lede: string | null }> = {
    a: { pre: 'Room to think, under ', hl: 'every question.', post: '', lede: 'Turn past-year papers into worksheets you can write on.' },
    b: { pre: 'Room under ', hl: 'every question.', post: '', lede: 'Past-year papers and tutorials, ready to write on.' },
    c: { pre: 'Room to think, under ', hl: 'every question.', post: '', lede: null },
    d: { pre: '', hl: 'Every question', post: ', with room to think.', lede: 'Drop in a past-year paper. Get it back ready to write on.' },
    e: {
      pre: 'Room to think, under ',
      hl: 'every question.',
      post: '',
      lede: 'Margin turns past-year papers and tutorials into worksheets with working space under each question.',
    },
  };
  const copy = $derived(copies[choice.copy]);

  // ---- The "M": centre the glyph's ink, not its advance box, on the whole tile -----------------
  // Measured at 100px for sub-pixel precision, then scaled to the mark's size.
  let markGlyph = $state<HTMLElement>();
  let markFix = $state({ x: 0, y: 0 });
  // ---- The highlighter band: from just above cap height to just under the baseline, in em ------
  let h1El = $state<HTMLElement>();
  let band = $state({ top: 0.2, h: 0.86 });
  function measure() {
    const c = document.createElement('canvas').getContext('2d');
    if (!c) return;
    if (markGlyph) {
      const cs = getComputedStyle(markGlyph);
      const fs = parseFloat(cs.fontSize);
      c.font = `${cs.fontWeight} 100px ${cs.fontFamily}`;
      const m = c.measureText('M');
      const k = fs / 100;
      const inkL = -m.actualBoundingBoxLeft * k;
      const inkR = m.actualBoundingBoxRight * k;
      const lh = cs.lineHeight === 'normal' ? fs * 1.2 : parseFloat(cs.lineHeight);
      const A = m.fontBoundingBoxAscent * k;
      const D = m.fontBoundingBoxDescent * k;
      const baseline = (lh - (A + D)) / 2 + A; // from the top of the glyph's line box
      const inkMid = baseline - (m.actualBoundingBoxAscent * k - m.actualBoundingBoxDescent * k) / 2;
      markFix = { x: (m.width * k) / 2 - (inkL + inkR) / 2, y: lh / 2 - inkMid };
    }
    const hl = h1El?.querySelector('.hl');
    if (hl) {
      const cs = getComputedStyle(hl);
      c.font = `${cs.fontStyle} ${cs.fontWeight} 100px ${cs.fontFamily}`;
      const m = c.measureText('H');
      const A = m.fontBoundingBoxAscent / 100;
      const cap = m.actualBoundingBoxAscent / 100;
      // The inline box's top is the font's ascent above the baseline; the band starts a touch over cap height.
      band = { top: A - cap - 0.05, h: cap + 0.05 + 0.17 };
    }
  }
  onMount(() => {
    document.fonts.ready.then(measure);
  });

  // ---- cta=d: the nav button turns solid once the hero's button has scrolled under the nav ------
  let heroBtn = $state<HTMLElement>();
  let heroGone = $state(false);
  $effect(() => {
    if (choice.cta !== 'd' || !heroBtn) return;
    const io = new IntersectionObserver(([e]) => (heroGone = !e.isIntersecting), { rootMargin: '-72px 0px 0px 0px' });
    io.observe(heroBtn);
    return () => io.disconnect();
  });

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
  const H = S + trimmed + 72;
  // The whole-page bracket: down the right edge of the stack, from the back sheet's top to the page's foot.
  const BX = PW + 32;
  const B_TOP = S - 14;
  const B_BOTTOM = S + trimmed;
  const brace = `M ${BX - 7} ${B_TOP} Q ${BX} ${B_TOP} ${BX} ${B_TOP + 8} V ${B_BOTTOM - 8} Q ${BX} ${B_BOTTOM} ${BX - 7} ${B_BOTTOM}`;
  // Notes 1 and 2 sit beside the spots they mark; 3 and 4 hang off the bracket's lower half.
  const NOTE_Y = [S + labelY.worksheet + 6, S + wsMid, S + trimmed - 210, S + trimmed - 70];

  type Mode = 'source' | 'worksheet';
  const leaders: { d: (m: Mode) => string; only?: Mode; whole?: boolean }[] = [
    { d: (m) => `M 144 ${S + labelY[m]} H ${PW + 18} L ${PW + 44} ${NOTE_Y[0]} H ${NX - 12}` },
    { d: () => `M ${PW - 17} ${NOTE_Y[1]} H ${NX - 12}`, only: 'worksheet' },
    { d: () => `M ${BX} ${NOTE_Y[2]} H ${NX - 14}`, whole: true },
    { d: () => `M ${BX} ${NOTE_Y[3]} H ${NX - 14}`, whole: true },
  ];

  // Numbered marks on the page itself: desk position (x, y) and, for the cropped phone view, (xm, ym).
  // Only the notes about one spot get a mark; the whole-page notes have their number once, on the note.
  const marks: { n: number; x: number; y: (m: Mode) => number; xm: number; ym?: number; only?: Mode }[] = [
    { n: 1, x: 132, y: (m) => labelY[m], xm: 132 },
    { n: 2, x: PW - 29, y: () => wsMid, xm: 18, ym: wsTop + 40, only: 'worksheet' },
  ];

  const notes = [
    { title: 'Set up once per course, share it with your class.', body: 'A rule set teaches Margin how your school labels questions, and travels as a link.' },
    { title: 'Space under every sub-part.', body: 'Ruled working space under each question and sub-part, ready to print or write on.' },
    { title: 'A whole batch, one ZIP.', body: 'Up to 100 papers in one go, so a whole semester is one download.', whole: true },
    { title: 'Never uploaded.', body: 'Margin works on your PDFs right in your browser, so they’re never sent to us.', whole: true },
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

  // FAQ: grow and shrink the native <details> with the Web Animations API, so every browser
  // animates. The summary keeps its native semantics and keys (Enter and Space fire click).
  function accordion(details: HTMLDetailsElement) {
    const summary = details.querySelector('summary') as HTMLElement;
    const answer = details.querySelector('.answer') as HTMLElement;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let height: Animation | null = null;
    let fade: Animation | null = null;

    function stop() {
      height?.cancel();
      fade?.cancel();
      height = fade = null;
    }
    function settle() {
      details.style.height = '';
      details.style.overflow = '';
      details.classList.remove('closing');
      height = fade = null;
    }
    function run(opening: boolean) {
      const from = details.offsetHeight;
      const fadeFrom = fade ? Number(getComputedStyle(answer).opacity) : opening ? 0 : 1;
      stop();
      const ease = getComputedStyle(details).getPropertyValue('--ease-out').trim() || 'ease-out';
      details.style.overflow = 'hidden';
      if (opening) {
        details.classList.remove('closing');
        details.open = true;
      } else {
        details.classList.add('closing');
      }
      const edge = details.offsetHeight - details.clientHeight; // the bottom rule
      const to = summary.offsetHeight + (opening ? answer.offsetHeight : 0) + edge;
      const duration = 240;
      height = details.animate({ height: [`${from}px`, `${to}px`] }, { duration, easing: ease });
      fade = answer.animate(
        opening
          ? [{ opacity: fadeFrom }, { opacity: fadeFrom, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 1 }]
          : [{ opacity: fadeFrom }, { opacity: 0, offset: 0.7 }, { opacity: 0 }],
        { duration, easing: 'linear', fill: 'both' },
      );
      height.onfinish = () => {
        if (!opening) details.open = false;
        fade?.cancel();
        settle();
      };
    }
    function onClick(e: MouseEvent) {
      if (still.matches) return;
      e.preventDefault();
      const opening = !details.open || details.classList.contains('closing');
      run(opening);
    }
    summary.addEventListener('click', onClick);
    return {
      destroy() {
        summary.removeEventListener('click', onClick);
        stop();
      },
    };
  }
</script>

<div class="landing">
  <header class="nav">
    <a class="brand" href="#top"
      ><span class="mark" class:centred={choice.mark === 'a'} style:--mx="{markFix.x}px" style:--my="{markFix.y}px" aria-hidden="true"
        ><span class="m" bind:this={markGlyph}>M</span></span
      >Margin</a
    >
    <nav aria-label="Main">
      <a href="#features">Features</a>
      <a href="#how">How it works</a>
      <a href="#faq">FAQ</a>
      <a
        class="btn small nav-cta"
        class:secondary={choice.cta === 'e'}
        class:solid={choice.cta === 'd' && heroGone}
        data-cta={choice.cta}
        href={TOOL}
        aria-label="Make a worksheet"><span class="long">Make a worksheet</span><span class="short">Make one</span></a
      >
    </nav>
  </header>

  <main>
    <section class="hero" id="top" aria-labelledby="hero-title">
      <div class="copy">
        <h1 id="hero-title" class="rise" style:--i="0" style:--hl-top="{band.top}em" style:--hl-h="{band.h}em" bind:this={h1El}>
          {#key choice.hl + choice.copy}{copy.pre}<span class="hl hl-{choice.hl}">{copy.hl}</span>{copy.post}{/key}
        </h1>
        {#if copy.lede}<p class="lede rise" style:--i="1">{copy.lede}</p>{/if}
        <div class="cta rise" style:--i="2">
          <a class="btn" href={TOOL} bind:this={heroBtn}>Make a worksheet <Icon name="arrow-right" size={18} /></a>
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
          <path class="brace" d={brace} vector-effect="non-scaling-stroke" />
          {#each leaders as l, i (i)}
            <path
              class:only={l.only && l.only !== mode}
              class:whole={l.whole}
              style:d={`path("${l.d(mode)}")`}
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
            {#if note.whole && !notes[i - 1]?.whole}
              <li class="group" aria-hidden="true">About the whole worksheet</li>
            {/if}
            <li style:--ny={NOTE_Y[i]} class:whole={note.whole}>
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
              <div class="answer"><p>{f.a}</p></div>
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

{#if import.meta.env.DEV}
  <div class="lab" role="group" aria-label="Hero lab options">
    {#each dims as d (d.key)}
      <div class="lab-row">
        <span class="lab-k">{d.label}</span>
        <button type="button" onclick={() => step(d, -1)} aria-label="Previous {d.label} option">‹</button>
        <span class="lab-v"><b>{choice[d.key]}</b> {optName(d)}</span>
        <button type="button" onclick={() => step(d, 1)} aria-label="Next {d.label} option">›</button>
      </div>
    {/each}
  </div>
{/if}

<style>
  /* Flat Desk Rule: nothing casts a shadow at rest; the top highlight on the primary button stays.
     The rest face is a solid colour, not app.css's gradient: a gradient can't interpolate, so the
     hover used to snap. Going in takes --base on --ease-out; coming back is slower and gentler, so
     flicking the pointer across reads as a soft swell. */
  .landing :global(.btn) {
    --settle: 320ms cubic-bezier(0.33, 0, 0.2, 1);
    background: var(--accent);
    box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.14);
    transition:
      background-color var(--settle),
      border-color var(--settle),
      color var(--settle),
      box-shadow var(--settle),
      transform var(--settle);
  }
  .landing :global(.btn.secondary) {
    height: 36px;
    background: var(--raised);
    border-color: var(--line-strong);
    color: var(--accent);
    box-shadow: none;
  }
  .landing :global(.btn:active:not(:disabled)) {
    background: var(--accent-hover);
    box-shadow: inset 0 1px 2px rgb(0 0 0 / 0.3);
    transform: none;
    transition-duration: var(--fast);
  }
  .landing :global(.btn.secondary:active:not(:disabled)) {
    background: var(--sunken);
    box-shadow: var(--inset);
  }
  .short {
    display: none;
  }
  .landing {
    --stitch: 1.5px dashed color-mix(in srgb, var(--control) 55%, transparent);
    --margin-rule: color-mix(in srgb, var(--warn) 32%, transparent);
    --rule: color-mix(in srgb, var(--accent) 14%, transparent);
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
  /* mark=a: the spine is painted, so it no longer shrinks the content box, and the glyph moves by its
     measured ink offset so the M's ink sits on the tile's centre. */
  .mark.centred {
    border-left: 0;
    background: linear-gradient(to right, var(--accent-hover) 3px, var(--accent) 3px);
  }
  .mark.centred .m {
    translate: var(--mx) var(--my);
  }

  /* Nav button options. Rest and hover keep round 2's timing: --settle (320ms) back, --base in. */
  .landing .nav-cta:not(.secondary) {
    height: 36px;
    color: var(--accent);
    box-shadow: none;
  }
  .landing .nav-cta[data-cta='a'],
  .landing .nav-cta[data-cta='d'] {
    /* A 1.5px pen line: Chrome snaps borders to whole pixels, so a half-pixel inset ring tops up the 1px border. */
    --pen: color-mix(in srgb, var(--accent) 75%, var(--bg));
    background: transparent;
    border: 1px solid var(--pen);
    box-shadow: inset 0 0 0 0.5px var(--pen);
  }
  .landing .nav-cta[data-cta='b'] {
    background: var(--sunken);
    border-color: color-mix(in srgb, var(--line-strong) 70%, var(--sunken));
  }
  .landing .nav-cta[data-cta='c'] {
    background: var(--accent-soft);
    border-color: color-mix(in srgb, var(--warn) 38%, var(--accent-soft));
  }
  /* cta=d once the hero's own button is gone: the one solid Bound Black button in view. */
  .landing .nav-cta.solid {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--accent-ink);
    box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.14);
    transition-duration: var(--base);
    transition-timing-function: var(--ease-out);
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
  /* Round 3: the page gives up about 20px and the headline steps down within the Display token, so
     "Room to think, under" fits one line and the headline sits on two at 1440. */
  .hero {
    --pw: clamp(520px, 43vw - 40px, 600px);
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 56px;
    align-items: start;
    padding: 24px 0 64px;
  }
  .copy {
    padding-top: 72px;
    max-width: 28rem;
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
    font: 500 clamp(40px, 3.2vw, 60px) / 1.08 var(--font-display);
    letter-spacing: -0.01em;
    margin: 0 0 24px;
    isolation: isolate;
  }
  .hl {
    white-space: nowrap;
  }
  /* hl=d, round 2: a sweep over the lower part of the line. */
  .hl-d {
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
  /* hl=a/b/c: the wash covers the words, cap height to just under the baseline (--hl-top/--hl-h are
     measured from the font). It sits behind the ink, so the letters stay crisp, and wipes in left to right. */
  .hl-a,
  .hl-b,
  .hl-c {
    position: relative;
    font-style: italic;
  }
  .hl-a::before,
  .hl-b::before,
  .hl-c::before,
  .hl-c::after {
    content: '';
    position: absolute;
    z-index: -1;
    top: var(--hl-top);
    height: var(--hl-h);
    left: -0.1em;
    right: -0.07em;
    background: color-mix(in srgb, var(--highlight) 62%, transparent);
    clip-path: inset(0 100% 0 0);
    animation: wipe 800ms var(--ease-out) 900ms forwards;
  }
  @keyframes wipe {
    to {
      clip-path: inset(0 0 0 0);
    }
  }
  /* A chisel-tip marker: parallel slanted ends, faintly wavering edges, a touch more ink along them. */
  .hl-a::before,
  .hl-c::before,
  .hl-c::after {
    --chisel: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 40' preserveAspectRatio='none'%3E%3Cpath d='M5 1.6C40 0.4 88 2.4 140 1.1S188 2 199.4 0.9L195.6 38.7C160 39.6 110 37.6 62 39S12 38.3 0.6 39.3Z'/%3E%3C/svg%3E");
    mask: var(--chisel) 0 0 / 100% 100% no-repeat;
    background:
      linear-gradient(
        to bottom,
        color-mix(in srgb, var(--highlight) 28%, transparent),
        transparent 14%,
        transparent 86%,
        color-mix(in srgb, var(--highlight) 28%, transparent)
      ),
      color-mix(in srgb, var(--highlight) 56%, transparent);
    rotate: -0.4deg;
  }
  /* A clean typographic band. */
  .hl-b::before {
    border-radius: 0.07em;
  }
  /* Marked twice: two lighter passes, a little apart, the second a beat later. */
  .hl-c::before,
  .hl-c::after {
    background: color-mix(in srgb, var(--highlight) 42%, transparent);
  }
  .hl-c::before {
    top: calc(var(--hl-top) - 0.04em);
    height: calc(var(--hl-h) * 0.9);
    left: -0.13em;
    right: 0;
    rotate: -0.7deg;
  }
  .hl-c::after {
    top: calc(var(--hl-top) + var(--hl-h) * 0.14);
    height: calc(var(--hl-h) * 0.9);
    left: -0.03em;
    right: -0.12em;
    rotate: 0.35deg;
    animation-delay: 1080ms;
  }
  .lede {
    text-wrap: balance;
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
  /* The whole-page bracket: one pencil stroke down the margin, like bracketing a page in a notebook. */
  .leaders .brace {
    stroke: color-mix(in srgb, var(--control) 85%, transparent);
    stroke-width: 1.5;
    stroke-dasharray: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  /* The whole-page notes branch off the bracket with a short solid tick, not a pointing dash. */
  .leaders path.whole {
    stroke: color-mix(in srgb, var(--control) 85%, transparent);
    stroke-dasharray: none;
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
  .notes .group {
    display: none;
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

  /* How it works (from the flat variant): ruled rows, the step number left of the pad's margin rule. */
  .ruled-list {
    position: relative;
    margin: 0;
    padding: 0;
    list-style: none;
    border-top: 1px solid var(--rule);
  }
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
    column-gap: 0;
    min-height: 64px;
    padding: 20px 0 0;
    box-sizing: border-box;
    border-bottom: 1px solid var(--rule);
    font-size: 15px;
    line-height: 1.5;
  }
  .step .n {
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
    box-sizing: border-box;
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
  details[open]:not(.closing) summary :global(.icon) {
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
      border-color: var(--accent-hover);
      box-shadow:
        inset 0 1px 0 rgb(255 255 255 / 0.1),
        var(--e2);
      transform: translateY(-1px);
      transition-duration: var(--base);
      transition-timing-function: var(--ease-out);
    }
    .landing :global(.btn.secondary:hover:not(:disabled)) {
      background: var(--paper);
      border-color: var(--ink-2);
      color: var(--accent);
      box-shadow: var(--e2);
    }
    .landing .nav-cta[data-cta='a']:hover:not(:disabled),
    .landing .nav-cta[data-cta='d']:not(.solid):hover:not(:disabled) {
      background: color-mix(in srgb, var(--accent) 6%, transparent);
      border-color: var(--accent);
      color: var(--accent);
      box-shadow: inset 0 0 0 0.5px var(--accent);
    }
    .landing .nav-cta[data-cta='b']:hover:not(:disabled) {
      background: var(--line);
      border-color: var(--line-strong);
      color: var(--accent);
      box-shadow: none;
    }
    .landing .nav-cta[data-cta='c']:hover:not(:disabled) {
      background: color-mix(in srgb, var(--highlight) 30%, var(--accent-soft));
      border-color: color-mix(in srgb, var(--warn) 55%, var(--accent-soft));
      color: var(--accent);
      box-shadow: none;
    }
    .landing .nav-cta.solid:hover:not(:disabled) {
      color: var(--accent-ink);
    }
    .lab button:hover {
      background: rgb(255 255 255 / 0.2);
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
    .notes .group {
      display: block;
      padding: 28px 0 8px;
      font: italic 400 15px/1.4 var(--font-display);
      color: var(--muted);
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
    .step .n {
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
    .seg {
      flex: 1;
    }
    .seg button {
      height: 44px;
      padding: 0 12px;
    }
  }
  @media (max-width: 22rem) {
    nav .long {
      display: none;
    }
    nav .short {
      display: inline;
    }
  }
  /* Reduced motion: the hover still fades its colour, but nothing moves. */
  @media (prefers-reduced-motion: reduce) {
    .landing :global(.btn),
    .landing :global(.btn:hover:not(:disabled)) {
      transform: none !important;
      transition-property: background-color, border-color, color !important;
      transition-duration: var(--base) !important;
    }
  }

  /* Dev-only option picker: deliberately not in the design's palette. Bottom left, clear of the
     variant bar at bottom centre. */
  .lab {
    position: fixed;
    left: 16px;
    bottom: 16px;
    z-index: 9999;
    display: grid;
    gap: 2px;
    padding: 8px 8px 8px 12px;
    border-radius: 12px;
    background: #1d4ed8;
    color: #fff;
    font: 12px/1 system-ui, sans-serif;
    box-shadow: 0 6px 20px rgb(0 0 0 / 0.3);
  }
  .lab-row {
    display: grid;
    grid-template-columns: 5.5rem auto 9.5rem auto;
    align-items: center;
    gap: 4px;
  }
  .lab-k {
    opacity: 0.75;
  }
  .lab-v {
    text-align: center;
    white-space: nowrap;
  }
  .lab button {
    all: unset;
    cursor: pointer;
    width: 24px;
    height: 24px;
    display: grid;
    place-items: center;
    border-radius: 6px;
    font-size: 16px;
  }
  .lab button:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 0;
    background: rgb(255 255 255 / 0.2);
  }
</style>
