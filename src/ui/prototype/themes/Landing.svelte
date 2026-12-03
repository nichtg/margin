<script lang="ts">
  // PROTOTYPE, throwaway: the landing page at "/". The hero page loops from Source PDF to Worksheet.
  import { onDestroy, onMount } from 'svelte';
  import MockPage from './MockPage.svelte';
  import { reveal } from './reveal';

  let { onstart }: { onstart: () => void } = $props();

  let mode = $state<'source' | 'worksheet'>('source');
  let timer: ReturnType<typeof setInterval>;
  onMount(() => {
    setTimeout(() => (mode = 'worksheet'), 900);
    timer = setInterval(() => (mode = mode === 'source' ? 'worksheet' : 'source'), 3800);
  });
  onDestroy(() => clearInterval(timer));

  const features = [
    { icon: '¶', title: 'Space under every Question', body: 'Margin finds each Question and Sub-part and leaves room to work right beneath it.' },
    { icon: '⌂', title: 'Never leaves your device', body: 'Everything runs in your browser. Nothing is uploaded or kept. No account.' },
    { icon: '≡', title: 'A whole semester at once', body: 'Drop up to 100 papers in one Batch and download every Worksheet in one ZIP.' },
    { icon: '⇄', title: 'Tuned to your course', body: "Rule Sets teach Margin how your school's papers look. Share one in a link." },
  ];
  const steps = [
    { t: 'Drop your PDFs', d: 'One paper or a whole folder.' },
    { t: 'Check the split', d: 'Optional. Fix anything Margin got wrong.' },
    { t: 'Download', d: 'Print it, or open it on your tablet.' },
  ];
</script>

<div class="landing">
  <header class="nav">
    <div class="brand"><span class="mark">M</span> Margin</div>
    <nav>
      <a href="#features">Features</a>
      <a href="#how">How it works</a>
      <button class="btn small" onclick={onstart}>Open Margin</button>
    </nav>
  </header>

  <section class="hero">
    <div class="copy">
      <p class="label rise" style:--i="0">For past-year papers &amp; tutorial sheets</p>
      <h1 class="rise" style:--i="1">Room to think, under <span class="hl">every Question.</span></h1>
      <p class="lede rise" style:--i="2">
        Margin turns any past-year paper into a Worksheet with Working Space beneath each Question, ready to print or write on with your tablet.
      </p>
      <div class="cta rise" style:--i="3">
        <button class="btn" onclick={onstart}>Make a Worksheet <span class="arrow">→</span></button>
        <span class="private"><span class="lock">●</span> Free · No sign-up · Runs in your browser</span>
      </div>
    </div>

    <div class="stage rise" style:--i="2">
      <div class="behind b2"></div>
      <div class="behind b1"></div>
      <div class="front">
        <MockPage {mode} />
      </div>
      <div class="pill" class:right={mode === 'worksheet'}>
        <span class="knob"></span>
        <span class:on={mode === 'source'}>Source PDF</span>
        <span class:on={mode === 'worksheet'}>Worksheet</span>
      </div>
    </div>
  </section>

  <section id="features" class="features">
    {#each features as f, i (f.title)}
      <article use:reveal={i}>
        <span class="icon">{f.icon}</span>
        <h3>{f.title}</h3>
        <p>{f.body}</p>
      </article>
    {/each}
  </section>

  <section id="how" class="how" use:reveal>
    <h2>Three steps. About ten seconds.</h2>
    <ol>
      {#each steps as s, i (s.t)}
        <li use:reveal={i + 1}>
          <span class="n">{i + 1}</span>
          <strong>{s.t}</strong>
          <span>{s.d}</span>
        </li>
      {/each}
    </ol>
    <button class="btn" onclick={onstart}>Make a Worksheet <span class="arrow">→</span></button>
  </section>

  <footer>Margin · Open source · Your files stay on your device.</footer>
</div>

<style>
  .landing {
    max-width: 72rem;
    margin: 0 auto;
    padding: 0 32px 96px;
  }
  .nav {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 18px 0;
    background: color-mix(in srgb, var(--bg) 85%, transparent);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--line);
  }
  .brand {
    font: 600 20px var(--font-display);
    display: flex;
    gap: 10px;
    align-items: center;
  }
  .mark {
    width: 30px;
    height: 30px;
    display: grid;
    place-items: center;
    background: var(--accent);
    color: var(--accent-ink);
    border-radius: 8px;
    font-size: 16px;
    box-shadow: var(--e1);
  }
  nav {
    display: flex;
    gap: 24px;
    align-items: center;
  }
  nav a {
    color: var(--muted);
    text-decoration: none;
    font-size: 14px;
    transition: color var(--fast);
  }
  nav a:hover {
    color: var(--ink);
  }

  .hero {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 72px;
    align-items: center;
    padding: 96px 0 104px;
  }
  .rise {
    animation: rise var(--slow) var(--ease-out) both;
    animation-delay: calc(var(--i) * 110ms + 100ms);
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(18px);
    }
  }
  h1 {
    font: 500 clamp(38px, 5vw, 60px) / 1.06 var(--font-display);
    letter-spacing: -0.02em;
    margin: 14px 0 22px;
  }
  .hl {
    font-style: italic;
    background: linear-gradient(transparent 62%, var(--highlight) 62%, var(--highlight) 92%, transparent 92%) no-repeat;
    background-size: 0% 100%;
    animation: sweep 900ms var(--ease-out) 900ms forwards;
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
  }
  .cta {
    display: flex;
    gap: 18px;
    align-items: center;
    margin-top: 30px;
    flex-wrap: wrap;
  }
  .private {
    font-size: 13px;
    color: var(--muted);
  }
  .lock {
    color: var(--ok);
    font-size: 9px;
    vertical-align: 2px;
    margin-right: 4px;
  }

  .stage {
    position: relative;
    width: min(380px, 100%);
    justify-self: center;
  }
  .front {
    position: relative;
    z-index: 2;
    animation: float 7s ease-in-out infinite;
  }
  @keyframes float {
    50% {
      transform: translateY(-6px);
    }
  }
  .behind {
    position: absolute;
    inset: 0;
    background: var(--paper);
    border-radius: 4px;
    box-shadow: var(--e1);
  }
  .b1 {
    transform: rotate(4deg) translate(14px, 6px);
    opacity: 0.85;
  }
  .b2 {
    transform: rotate(-5deg) translate(-16px, 12px);
    opacity: 0.6;
  }
  .pill {
    position: absolute;
    z-index: 3;
    left: 50%;
    bottom: -22px;
    transform: translateX(-50%);
    display: grid;
    grid-template-columns: 1fr 1fr;
    padding: 4px;
    background: var(--raised);
    border-radius: 999px;
    box-shadow: var(--e3);
    font-size: 13px;
    font-weight: 500;
  }
  .pill span:not(.knob) {
    position: relative;
    z-index: 1;
    padding: 7px 14px;
    text-align: center;
    color: var(--muted);
    transition: color var(--base);
  }
  .pill span.on {
    color: var(--accent-ink);
  }
  .knob {
    position: absolute;
    top: 4px;
    bottom: 4px;
    left: 4px;
    width: calc(50% - 4px);
    background: var(--accent);
    border-radius: 999px;
    transition: transform var(--slow) var(--ease-spring);
  }
  .pill.right .knob {
    transform: translateX(100%);
  }

  .features {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
    padding: 40px 0 72px;
  }
  article {
    padding: 24px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--e1);
    transition:
      transform var(--base) var(--ease-out),
      box-shadow var(--base) var(--ease-out),
      opacity var(--slow) var(--ease-out);
  }
  article:global(.in):hover {
    transform: translateY(-4px);
    box-shadow: var(--e2);
  }
  .icon {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 10px;
    background: var(--accent-soft);
    color: var(--accent);
    font: 20px var(--font-display);
  }
  h3 {
    font: 600 18px/1.3 var(--font-display);
    margin: 16px 0 8px;
  }
  article p {
    color: var(--muted);
    line-height: 1.55;
    font-size: 14.5px;
    margin: 0;
  }

  .how {
    padding: 64px 48px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: calc(var(--radius) * 1.5);
    box-shadow: var(--e2);
    text-align: center;
  }
  h2 {
    font: 500 32px var(--font-display);
    margin: 0 0 40px;
  }
  ol {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 32px;
    padding: 0;
    margin: 0 0 40px;
    list-style: none;
    position: relative;
  }
  ol::before {
    content: '';
    position: absolute;
    top: 20px;
    left: 16%;
    right: 16%;
    border-top: 1px dashed var(--line-strong);
  }
  li {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    color: var(--muted);
    font-size: 14.5px;
  }
  li strong {
    color: var(--ink);
    font: 600 17px var(--font-display);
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
    font: 600 16px var(--font-display);
    margin-bottom: 8px;
    box-shadow: var(--e1);
  }
  footer {
    margin-top: 64px;
    color: var(--muted);
    font-size: 13px;
    text-align: center;
  }

  @media (max-width: 52rem) {
    .hero,
    .features,
    ol {
      grid-template-columns: 1fr;
    }
    .hero {
      gap: 56px;
      padding-top: 48px;
    }
    ol::before {
      display: none;
    }
    nav a {
      display: none;
    }
  }
</style>
