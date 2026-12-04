<script lang="ts">
  import { onMount } from 'svelte';
  import Icon, { type IconName } from '../Icon.svelte';
  import EditorDemo from './EditorDemo.svelte';
  import PaperPage from './PaperPage.svelte';
  import { reveal } from './reveal';

  // Every call to action opens the tool; the landing page never takes files itself.
  const TOOL = '/app';

  // The before/after flips every few seconds until the visitor picks a side; reduced motion shows the worksheet, still.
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

  const features: { icon: IconName; title: string; body: string }[] = [
    { icon: 'space', title: 'Space to work', body: 'Under every question and sub-part.' },
    { icon: 'device', title: 'We never see your PDFs', body: 'Margin works on them right in your browser, so they’re never sent to us.' },
    { icon: 'stack', title: 'A whole semester at once', body: 'Up to 100 papers in one batch, one ZIP.' },
    { icon: 'tune', title: 'Fits your course', body: 'Rule sets learn your school’s format.' },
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
        <p class="label rise" style:--i="0">For past-year papers and tutorial sheets</p>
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
        <div class="pill" class:right={mode === 'worksheet'} role="group" aria-label="Show the paper as">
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
      {#each features as f, i (f.title)}
        <article use:reveal={i}>
          <span class="ficon"><Icon name={f.icon} size={22} /></span>
          <h3>{f.title}</h3>
          <p>{f.body}</p>
        </article>
      {/each}
    </section>

    <section id="editor" class="showcase" aria-labelledby="editor-title">
      <div class="scopy" use:reveal>
        <p class="label">The editor</p>
        <h2 id="editor-title">Margin got a question wrong? Fix the split.</h2>
        <ul>
          {#each editorPoints as p (p)}
            <li><span class="tick" aria-hidden="true"></span>{p}</li>
          {/each}
        </ul>
        <p class="aside">Optional. Margin never changes what’s on the page itself.</p>
      </div>
      <div use:reveal={1}><EditorDemo /></div>
    </section>

    <section id="how" class="how" aria-labelledby="how-title">
      <h2 id="how-title" use:reveal>How it works</h2>
      <ol>
        {#each steps as s, i (s.title)}
          <li class="step" use:reveal={i + 1}>
            <span class="n" aria-hidden="true">{i + 1}</span>
            <strong>{s.title}{#if s.optional}<span class="opt">optional</span>{/if}</strong>
            <span>{s.body}</span>
          </li>
        {/each}
      </ol>
    </section>

    <section id="faq" class="faq" aria-labelledby="faq-title">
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
    max-width: 72rem;
    margin: 0 auto;
    padding: 0 32px 64px;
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
    border-radius: 8px;
    font-size: 17px;
    box-shadow: var(--e1);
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

  .hero {
    display: grid;
    grid-template-columns: 1.1fr 1fr;
    gap: 64px;
    /* Top-aligned, so the copy starts near the fold rather than floating halfway down beside the tall preview. */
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
    letter-spacing: -0.02em;
    margin: 16px 0 24px;
  }
  /* The one deliberate use of yellow outside a selected question: the highlighter stroke is the brand signature. */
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
  .private :global(.icon) {
    color: var(--ok);
  }

  /* The toggle sits below the page, clear of the stacked sheets, never over the worksheet. */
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
  .behind {
    position: absolute;
    inset: 0;
    background: var(--paper);
    border-radius: 4px;
    box-shadow:
      var(--e1),
      0 0 0 1px var(--shadow-tint);
  }
  .b1 {
    transform: rotate(3deg) translate(12px, 4px);
  }
  .b2 {
    transform: rotate(-4deg) translate(-12px, 8px);
    opacity: 0.7;
  }
  .pill {
    position: absolute;
    z-index: 3;
    left: 50%;
    top: calc(100% + 28px);
    transform: translateX(-50%);
    display: grid;
    grid-template-columns: 1fr 1fr;
    padding: 4px;
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: 999px;
    box-shadow: var(--e2);
  }
  .pill button {
    position: relative;
    z-index: 1;
    height: 32px;
    min-height: 0;
    padding: 0 16px;
    border: 0;
    box-shadow: none;
    border-radius: 999px;
    background: transparent;
    color: var(--muted);
    font: 500 13px/1 var(--font-ui);
    white-space: nowrap;
    cursor: pointer;
    transition: color var(--base);
  }
  .pill button.on {
    color: var(--accent-ink);
  }
  .pill button:active {
    background: transparent;
    box-shadow: none;
  }
  .knob {
    position: absolute;
    top: 4px;
    bottom: 4px;
    left: 4px;
    width: calc(50% - 4px);
    background: var(--accent);
    border-radius: 999px;
    box-shadow: var(--e1);
    transition: transform var(--slow) var(--ease-out);
  }
  .pill.right .knob {
    transform: translateX(100%);
  }

  .features {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    padding: 0 0 96px;
  }
  article {
    padding: 24px 20px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--e1);
  }
  .ficon {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: var(--radius-sm);
    background: var(--sunken);
    color: var(--ink);
    box-shadow: inset 0 0 0 1px var(--line);
  }
  h3 {
    font: 600 18px/1.3 var(--font-display);
    margin: 16px 0 8px;
  }
  article p {
    color: var(--muted);
    line-height: 1.55;
    font-size: 15px;
    margin: 0;
  }

  .how {
    margin-top: 96px;
    padding: 64px 48px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    box-shadow: var(--e2);
    text-align: center;
  }
  h2 {
    font: 500 32px/1.2 var(--font-display);
    letter-spacing: -0.01em;
    margin: 0 0 48px;
  }
  ol {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 32px;
    padding: 0;
    margin: 0;
    list-style: none;
    position: relative;
  }
  ol::before {
    content: '';
    position: absolute;
    top: 20px;
    left: 17%;
    right: 17%;
    border-top: 1px dashed var(--line-strong);
  }
  .step {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    color: var(--muted);
    font-size: 15px;
    line-height: 1.5;
  }
  .step strong {
    color: var(--ink);
    font: 600 18px/1.3 var(--font-display);
  }
  .n {
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--raised);
    border: 1px solid var(--line-strong);
    color: var(--accent);
    font: 600 16px/1 var(--font-display);
    margin-bottom: 12px;
    box-shadow: var(--e1);
  }
  .opt {
    margin-left: 8px;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--sunken);
    color: var(--muted);
    font: 500 11px/16px var(--font-ui);
    vertical-align: 2px;
  }

  .showcase {
    display: grid;
    grid-template-columns: 1fr 1.1fr;
    gap: 64px;
    align-items: center;
  }
  .scopy h2 {
    text-align: left;
    margin: 12px 0 24px;
  }
  .scopy ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
    font-size: 16px;
    line-height: 24px;
  }
  .scopy li {
    display: flex;
    gap: 12px;
    align-items: center;
  }
  .tick {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 2px;
    background: var(--accent);
  }
  .aside {
    margin: 24px 0 0;
    color: var(--muted);
    font-size: 14px;
  }

  .faq {
    max-width: 44rem;
    margin: 96px auto 0;
  }
  .faq h2 {
    text-align: center;
    margin-bottom: 32px;
  }
  .qs {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--e1);
  }
  details + details {
    border-top: 1px solid var(--line);
  }
  summary {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    min-height: 56px;
    padding: 0 24px;
    font: 600 17px/1.3 var(--font-display);
    cursor: pointer;
    list-style: none;
    border-radius: var(--radius);
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary :global(.icon) {
    color: var(--muted);
    transition: transform var(--base) var(--ease-out);
  }
  details[open] summary :global(.icon) {
    transform: rotate(180deg);
  }
  details p {
    margin: 0;
    padding: 0 24px 24px;
    color: var(--muted);
    font-size: 15px;
    line-height: 1.6;
    max-width: 36rem;
  }

  .final {
    margin-top: 64px;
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
    .pill button:hover:not(:disabled) {
      background: transparent;
      border-color: transparent;
      box-shadow: none;
      transform: none;
      color: var(--ink);
    }
    .pill button.on:hover:not(:disabled) {
      color: var(--accent-ink);
    }
    summary:hover :global(.icon) {
      color: var(--ink);
    }
    footer a:hover {
      text-decoration-color: currentColor;
    }
  }

  @media (max-width: 72rem) {
    .features {
      grid-template-columns: repeat(2, 1fr);
    }
  }
  @media (max-width: 52rem) {
    .hero,
    .showcase,
    ol {
      grid-template-columns: 1fr;
    }
    .showcase {
      gap: 32px;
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
    ol::before {
      display: none;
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
      grid-template-columns: 1fr;
      gap: 16px;
      padding-bottom: 64px;
    }
    .how {
      margin-top: 64px;
      padding: 48px 24px;
    }
    .faq,
    .final {
      margin-top: 64px;
    }
    .final {
      padding: 48px 0;
    }
    .final .btn {
      width: 100%;
    }
    summary {
      padding: 0 16px;
    }
    details p {
      padding: 0 16px 16px;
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
    ol {
      gap: 32px;
    }
    .stage {
      margin-bottom: 88px;
    }
    .pill button {
      height: 44px;
      padding: 0 20px;
    }
  }
</style>
