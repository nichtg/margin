<!--
  PROTOTYPE, throwaway. Variant "flat": the feature grid stays, but the whole body is redrawn
  flat in the Good Notebook language (stitched panel, ruled lists, outlined pages, no resting shadows).
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from '../../Icon.svelte';
  import EditorDemo from '../EditorDemo.svelte';
  import PaperPage from '../PaperPage.svelte';
  import { reveal } from '../reveal';

  const TOOL = '/app';

  let mode = $state<'source' | 'worksheet'>('source');
  let looping = $state(true);
  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      mode = 'worksheet';
      return;
    }
    const first = setTimeout(() => looping && (mode = 'worksheet'), 1400);
    const loop = setInterval(() => {
      if (looping) mode = mode === 'source' ? 'worksheet' : 'source';
    }, 4600);
    return () => {
      clearTimeout(first);
      clearInterval(loop);
    };
  });
  function pick(choice: 'source' | 'worksheet') {
    looping = false;
    mode = choice;
  }

  // Order follows the positioning: speed and low effort first, privacy supports it.
  const features: { fig: 'space' | 'batch' | 'share' | 'device'; title: string; body: string }[] = [
    { fig: 'space', title: 'Space to work', body: 'Under every question and sub-part.' },
    { fig: 'batch', title: 'A whole semester at once', body: 'Up to 100 papers in one batch, one ZIP.' },
    { fig: 'share', title: 'Fits your course', body: 'Set up your course once. Share it with your class in a link.' },
    { fig: 'device', title: 'We never see your PDFs', body: 'Margin works on them right in your browser, so they’re never sent to us.' },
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
      <a href="#editor">Editor</a>
      <a href="#faq">FAQ</a>
      <a class="btn small" href={TOOL}>Open Margin</a>
    </nav>
  </header>

  <main>
    <section class="hero" id="top" aria-labelledby="hero-title">
      <div class="copy">
        <p class="label rise" style:--i="0">For past-year papers and tutorials</p>
        <h1 id="hero-title" class="rise" style:--i="1">Room to think, under <span class="hl">every&nbsp;question.</span></h1>
        <p class="lede rise" style:--i="2">Margin turns past-year papers and tutorials into worksheets with working space under each question.</p>
        <div class="cta rise" style:--i="3">
          <a class="btn" href={TOOL}>Make a worksheet <Icon name="arrow-right" size={18} /></a>
          <span class="private"><Icon name="lock" size={16} />Free, no account. We never see your PDFs.</span>
        </div>
      </div>

      <div class="stage rise" style:--i="2">
        <div class="behind b2"></div>
        <div class="behind b1"></div>
        <div class="front">
          <PaperPage {mode} />
        </div>
        <div class="seg" class:right={mode === 'worksheet'} role="group" aria-label="Show the paper as">
          <span class="knob" aria-hidden="true"></span>
          <button type="button" class:on={mode === 'source'} aria-pressed={mode === 'source'} onclick={() => pick('source')}>Source PDF</button>
          <button type="button" class:on={mode === 'worksheet'} aria-pressed={mode === 'worksheet'} onclick={() => pick('worksheet')}
            >Worksheet</button
          >
        </div>
      </div>
    </section>

    <section id="features" class="features" aria-labelledby="features-title">
      <h2 id="features-title" class="sr-only">Features</h2>
      <div class="sheet">
        <div class="cells">
          {#each features as f, i (f.title)}
            <article use:reveal={i}>
              <div class="fig fig-{f.fig}" aria-hidden="true">
                {#if f.fig === 'space'}
                  <div class="crop">
                    <span class="qn">1</span>
                    <span class="bar w90"></span>
                    <span class="bar w70"></span>
                    <span class="ruled"></span>
                  </div>
                {:else if f.fig === 'batch'}
                  <div class="pile">
                    {#each { length: 6 } as _, k (k)}
                      <span class="sheetlet" style:--k={k}><span class="bar"></span><span class="bar short"></span><span class="ruled"></span></span>
                    {/each}
                  </div>
                {:else if f.fig === 'share'}
                  <div class="share">
                    <span class="chip"><span class="label">Rule set</span><span class="cname">Your course</span></span>
                    <span class="thread">
                      <Icon name="link" size={14} />
                      <span class="copies">
                        <span class="mini"></span><span class="mini"></span><span class="mini"></span>
                      </span>
                    </span>
                  </div>
                {:else}
                  <div class="device">
                    <span class="seal"><Icon name="lock" size={14} /></span>
                    <span class="sheetlet"><span class="bar"></span><span class="bar short"></span><span class="ruled"></span></span>
                  </div>
                {/if}
              </div>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </article>
          {/each}
        </div>
      </div>
    </section>

    <section id="editor" class="showcase" aria-labelledby="editor-title">
      <div class="scopy" use:reveal>
        <h2 id="editor-title">Margin got a question wrong? Fix the split.</h2>
        <ul>
          {#each editorPoints as p (p)}
            <li><span class="tick" aria-hidden="true"></span>{p}</li>
          {/each}
        </ul>
        <p class="aside">Optional. Margin never changes what’s on the page itself.</p>
      </div>
      <div class="demo-wrap" use:reveal={1}><EditorDemo /></div>
    </section>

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
  </main>

  <footer>
    <span>Margin</span>
    <span class="sep" aria-hidden="true">·</span>
    <a href="https://github.com/nichtg/margin">Open source on GitHub</a>
    <span class="sep" aria-hidden="true">·</span>
    <span>We never see your PDFs.</span>
  </footer>
</div>

<style>
  .landing {
    --stitch: 1.5px dashed color-mix(in srgb, var(--control) 55%, transparent);
    --rule: color-mix(in srgb, var(--accent) 14%, transparent);
    --margin-rule: color-mix(in srgb, var(--warn) 32%, transparent);
    max-width: 72rem;
    margin: 0 auto;
    padding: 0 32px 64px;
  }
  .landing ::selection {
    background: var(--accent-soft);
    color: var(--ink);
  }
  section[id] {
    scroll-margin-top: 88px;
  }

  /* Flat at rest: the shared buttons lose their resting e1, keep the faint top highlight. */
  .landing :global(.btn) {
    box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.14);
  }
  .landing :global(.btn:active) {
    box-shadow: inset 0 1px 2px rgb(0 0 0 / 0.3);
    transform: translateY(2px);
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
  /* A tiny bound book: square-ish spine side, a darker 3px spine, no shadow. */
  .mark {
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    padding-left: 3px;
    box-sizing: border-box;
    background: linear-gradient(to right, var(--accent-hover) 0 3px, var(--accent) 3px);
    color: var(--accent-ink);
    border-radius: 4px 9px 9px 4px;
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

  /* Hero: layout unchanged, depth removed. */
  .hero {
    display: grid;
    grid-template-columns: 1.1fr 1fr;
    gap: 64px;
    align-items: start;
    padding: 56px 0 72px;
  }
  .copy {
    padding-top: 64px;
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
  .copy .label {
    margin: 0;
  }
  h1 {
    font: 500 clamp(40px, 5vw, 60px) / 1.08 var(--font-display);
    letter-spacing: -0.01em;
    margin: 16px 0 24px;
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
    max-width: 30rem;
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

  .stage {
    position: relative;
    width: min(360px, 100%);
    justify-self: center;
    margin-bottom: 76px;
  }
  .front {
    position: relative;
    z-index: 2;
  }
  /* The worksheet page: 3px corners, a 1px Ruled Edge outline, no shadow. */
  .stage .front :global(.page) {
    box-shadow: none;
    border-radius: 3px;
    outline: 1px solid var(--line-strong);
    outline-offset: -1px;
  }
  /* The paper stack behind it, drawn as offset outlines rather than lifted sheets. */
  .behind {
    position: absolute;
    inset: 0;
    background: var(--paper);
    border: 1px solid var(--line-strong);
    border-radius: 3px;
  }
  .b1 {
    transform: translate(9px, 9px);
  }
  .b2 {
    transform: translate(18px, 18px);
    background: var(--raised);
    border-color: color-mix(in srgb, var(--line-strong) 70%, transparent);
  }
  /* The before/after toggle, drawn as the tool's segmented control: a pressed-paper track. */
  .seg {
    position: absolute;
    z-index: 3;
    left: 50%;
    top: calc(100% + 36px);
    transform: translateX(-50%);
    display: grid;
    grid-template-columns: 1fr 1fr;
    padding: 3px;
    background: var(--sunken);
    border: 1px solid var(--line);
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

  /* Features: one stitched sheet on the desk, divided by stitching, each cell with its own drawing. */
  .features {
    padding: 24px 0 112px;
  }
  .sheet {
    border: var(--stitch);
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--surface) 45%, transparent);
    overflow: hidden;
  }
  .cells {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    margin: -1.5px 0 0 -1.5px;
  }
  article {
    padding: 28px 24px 32px;
    border-top: var(--stitch);
    border-left: var(--stitch);
  }
  .fig {
    height: 108px;
    display: flex;
    align-items: flex-end;
    margin-bottom: 20px;
    border-bottom: 1px solid var(--line);
  }
  h3 {
    font: 600 18px/1.3 var(--font-display);
    letter-spacing: -0.01em;
    margin: 0 0 6px;
  }
  article p {
    color: var(--muted);
    line-height: 1.55;
    font-size: 15px;
    margin: 0;
    max-width: 22rem;
  }

  /* Shared drawing parts: text bars and a ruled working-space swatch, as on a real worksheet. */
  .bar {
    display: block;
    height: 3px;
    border-radius: 2px;
    background: color-mix(in srgb, var(--ink) 55%, transparent);
  }
  .bar.short {
    width: 60%;
  }
  .ruled {
    display: block;
    background: var(--ws-pattern);
    border: 1px dashed color-mix(in srgb, var(--accent) 40%, transparent);
    border-radius: 3px;
    box-sizing: border-box;
  }
  .sheetlet {
    display: flex;
    flex-direction: column;
    gap: 3px;
    width: 46px;
    height: 62px;
    padding: 7px 6px 0;
    box-sizing: border-box;
    background: var(--paper);
    border: 1px solid var(--line-strong);
    border-radius: 3px;
  }
  .sheetlet .ruled {
    height: 26px;
    margin-top: 2px;
  }

  /* Space to work: a cropped page, question then ruled working space, running off the bottom. */
  .crop {
    position: relative;
    width: 188px;
    height: 96px;
    padding: 12px 14px 0 30px;
    box-sizing: border-box;
    background: var(--paper);
    border: 1px solid var(--line-strong);
    border-bottom: 0;
    border-radius: 3px 3px 0 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
    mask-image: linear-gradient(to bottom, #000 70%, transparent);
  }
  .qn {
    position: absolute;
    left: 13px;
    top: 7px;
    font: 700 11px/1 var(--font-display);
    color: var(--ink);
  }
  .crop .w90 {
    width: 92%;
  }
  .crop .w70 {
    width: 64%;
  }
  .crop .ruled {
    flex: 1;
    margin-top: 5px;
  }

  /* A whole semester: a run of worksheets laid edge over edge. */
  .pile {
    display: flex;
    padding-bottom: 10px;
  }
  .pile .sheetlet {
    margin-left: -20px;
    transform: translateY(calc(var(--k) * -3px));
  }
  .pile .sheetlet:first-child {
    margin-left: 0;
  }

  /* Fits your course: one rule set, threaded out to the class as copies. */
  .share {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    padding-bottom: 12px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 30px;
    padding: 0 12px;
    border: 1.5px dashed var(--line-strong);
    border-radius: var(--radius-sm);
    white-space: nowrap;
  }
  .chip .label {
    line-height: 1;
  }
  .cname {
    font: 500 13px/1 var(--font-ui);
    color: var(--ink);
  }
  .thread {
    position: relative;
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: 18px;
    padding-left: 18px;
    color: var(--muted);
  }
  .thread::before {
    content: '';
    position: absolute;
    left: 0;
    top: -9px;
    width: 12px;
    height: 20px;
    border-left: var(--stitch);
    border-bottom: var(--stitch);
    border-bottom-left-radius: 6px;
  }
  .copies {
    display: flex;
    gap: 6px;
  }
  .mini {
    width: 30px;
    height: 16px;
    border: 1.5px dashed var(--line-strong);
    border-radius: 5px;
  }

  /* We never see your PDFs: the page stays inside the line of your own device. */
  .device {
    position: relative;
    display: grid;
    place-items: center;
    width: 144px;
    height: 82px;
    margin-bottom: 10px;
    border: var(--stitch);
    border-radius: var(--radius-sm);
  }
  .device .sheetlet {
    width: 34px;
    height: 46px;
  }
  .device .sheetlet .ruled {
    height: 16px;
  }
  .seal {
    position: absolute;
    top: -10px;
    right: 14px;
    display: grid;
    place-items: center;
    width: 20px;
    height: 18px;
    background: var(--bg);
    color: var(--muted);
  }

  /* Editor: same component, sat in a stitched well instead of a shadowed one. */
  .showcase {
    display: grid;
    grid-template-columns: 1fr 1.1fr;
    gap: 64px;
    align-items: center;
  }
  h2 {
    font: 500 32px/1.2 var(--font-display);
    letter-spacing: -0.01em;
    margin: 0 0 48px;
  }
  .scopy h2 {
    margin: 0 0 24px;
  }
  .scopy ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
    font-size: 15px;
    line-height: 24px;
  }
  .scopy li {
    display: flex;
    gap: 12px;
    align-items: center;
  }
  .tick {
    flex: none;
    width: 7px;
    height: 7px;
    border-radius: 2px;
    background: var(--accent);
  }
  .aside {
    margin: 24px 0 0;
    color: var(--ink-2);
    font: italic 400 15px/1.5 var(--font-display);
  }
  .demo-wrap :global(.demo) {
    background: color-mix(in srgb, var(--sunken) 55%, transparent);
    border: var(--stitch);
    box-shadow: none;
  }
  .demo-wrap :global(.demo .page) {
    box-shadow: none;
    border-radius: 3px;
    outline: 1px solid var(--line-strong);
    outline-offset: -1px;
  }
  .demo-wrap :global(.demo .grip),
  .demo-wrap :global(.demo .merged) {
    box-shadow: none;
  }

  /* How it works and FAQ: heading in the left margin, the content on ruled lines. */
  .split {
    display: grid;
    grid-template-columns: 15rem 1fr;
    gap: 48px 64px;
    align-items: start;
    margin-top: 112px;
  }
  .split h2 {
    margin: 0;
    padding-top: 8px;
  }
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
    column-gap: 0;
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

  .qs {
    border-top: 1px solid var(--line-strong);
  }
  details {
    border-bottom: 1px solid var(--line);
  }
  details:last-child {
    border-bottom-color: var(--line-strong);
  }
  summary {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    min-height: 60px;
    padding: 0 4px;
    font: 500 16px/1.35 var(--font-ui);
    cursor: pointer;
    list-style: none;
    border-radius: var(--radius-xs);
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
    padding: 0 4px 24px;
    color: var(--muted);
    font-size: 15px;
    line-height: 1.6;
    max-width: 38rem;
  }

  .final {
    margin-top: 112px;
    padding: 64px 24px 72px;
    text-align: center;
    border-top: var(--stitch);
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
    /* Depth only as an answer to the hand. */
    .landing :global(.btn:hover:not(:disabled)) {
      box-shadow:
        inset 0 1px 0 rgb(255 255 255 / 0.1),
        var(--e2);
    }
    .landing :global(.btn:active:hover) {
      box-shadow: inset 0 1px 2px rgb(0 0 0 / 0.3);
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
    summary:hover {
      color: var(--ink);
    }
    summary:hover :global(.icon) {
      color: var(--ink);
    }
    footer a:hover {
      text-decoration-color: currentColor;
    }
  }

  @media (max-width: 72rem) {
    .cells {
      grid-template-columns: repeat(2, 1fr);
    }
  }
  @media (max-width: 52rem) {
    .hero,
    .showcase,
    .split {
      grid-template-columns: 1fr;
    }
    .showcase {
      gap: 32px;
    }
    .split {
      gap: 24px;
    }
    .hero {
      gap: 48px;
      padding: 48px 0 88px;
    }
    .copy {
      padding-top: 0;
    }
    .stage {
      width: min(320px, 100%);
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
    .hero {
      padding-top: 40px;
    }
    .cta .btn {
      width: 100%;
    }
    .features {
      padding-bottom: 72px;
    }
    /* One column: each feature becomes a row, the drawing in the left margin of the sheet. */
    .cells {
      grid-template-columns: 1fr;
    }
    article {
      display: grid;
      grid-template-columns: 96px 1fr;
      column-gap: 16px;
      align-items: start;
      padding: 20px 16px 22px;
    }
    .fig {
      grid-row: span 2;
      height: auto;
      min-height: 64px;
      margin: 0;
      border: 0;
      justify-content: center;
      align-items: center;
      align-self: center;
      transform-origin: center;
      zoom: 0.56;
    }
    h3 {
      margin-top: 2px;
      font-size: 17px;
    }
    article p {
      font-size: 14px;
    }
    .split,
    .final {
      margin-top: 72px;
    }
    .final {
      padding: 48px 0;
    }
    .final .btn {
      width: 100%;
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
    footer .sep {
      display: none;
    }
    footer {
      flex-direction: column;
      align-items: center;
    }
    h2 {
      font-size: 26px;
      margin-bottom: 32px;
    }
    .stage {
      margin-bottom: 96px;
    }
    .seg button {
      height: 44px;
      padding: 0 20px;
    }
  }
</style>
