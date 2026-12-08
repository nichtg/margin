<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from '../Icon.svelte';
  import AnnotatedPage from './AnnotatedPage.svelte';
  import { highlighter } from './highlighter';
  import { HERO_CTA_ID, SAMPLE_PAPER, TOOL } from './links';
  import { prefersReducedMotion } from './motion';
  import type { PaperMode } from './paper';

  const FIRST_FLIP_MS = 2800;
  const FLIP_EVERY_MS = 5200;

  let hero: HTMLElement;
  let mode = $state<PaperMode>('source');
  let looping = true;

  function flip() {
    if (looping) mode = mode === 'source' ? 'worksheet' : 'source';
  }

  function flipOnceInView(): () => void {
    let first: ReturnType<typeof setTimeout> | undefined;
    let loop: ReturnType<typeof setInterval> | undefined;
    const inView = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      inView.disconnect();
      first = setTimeout(() => {
        flip();
        loop = setInterval(flip, FLIP_EVERY_MS);
      }, FIRST_FLIP_MS);
    });
    inView.observe(hero);
    return () => {
      inView.disconnect();
      clearTimeout(first);
      clearInterval(loop);
    };
  }

  onMount(() => {
    if (prefersReducedMotion()) {
      mode = 'worksheet';
      return;
    }
    return flipOnceInView();
  });

  function pick(choice: PaperMode) {
    looping = false;
    mode = choice;
  }
</script>

<section class="hero" id="top" aria-labelledby="hero-title" bind:this={hero}>
  <div class="copy">
    <h1 id="hero-title" class="rise" style:--i="0">Room to think, under <span class="hl" use:highlighter>every&nbsp;question.</span></h1>
    <p class="lede rise" style:--i="1">Turn past-year papers and tutorials into worksheets you can write on.</p>
    <div class="cta rise" style:--i="2">
      <a class="btn" id={HERO_CTA_ID} href={TOOL}>Make a worksheet <Icon name="arrow-right" size={18} /></a>
      <span class="private"><Icon name="lock" size={16} />Free, no account.</span>
    </div>
    <p class="try rise" style:--i="2"><a href={SAMPLE_PAPER}>Try it with a sample paper</a></p>
    <p class="eligible rise" style:--i="3">Papers with numbered questions work. Scans can be marked by hand.</p>
  </div>

  <div class="stage rise" style:--i="1">
    <AnnotatedPage {mode} onpick={pick} />
  </div>
</section>

<style>
  .hero {
    container-type: inline-size;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 48px;
    align-items: start;
    padding: 24px 0 64px;
  }
  .stage {
    --page-width: 600px;
    --notes-width: 232px;
  }
  .copy {
    padding-top: 72px;
    max-width: 28rem;
  }
  .rise {
    --rise-first: 80ms;
    --rise-stagger: 100ms;
    animation: rise var(--slow) var(--ease-out) both;
    animation-delay: calc(var(--i) * var(--rise-stagger) + var(--rise-first));
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(12px);
    }
  }
  h1 {
    font: 500 clamp(40px, 3.2vw, 48px) / 1.08 var(--font-display);
    letter-spacing: -0.01em;
    margin: 0 0 24px;
    isolation: isolate;
  }
  .hl {
    --wipe-duration: 800ms;
    --wipe-after-rise: 900ms;
    --band-top: 0.2em;
    --band-height: 0.86em;
    position: relative;
    font-style: italic;
    white-space: nowrap;
  }
  .hl::before {
    content: '';
    position: absolute;
    z-index: -1;
    top: var(--band-top);
    height: var(--band-height);
    left: -0.1em;
    right: -0.07em;
    background:
      linear-gradient(
        to bottom,
        color-mix(in srgb, var(--highlight) 24%, transparent),
        transparent 14%,
        transparent 86%,
        color-mix(in srgb, var(--highlight) 24%, transparent)
      ),
      color-mix(in srgb, var(--highlight) 58%, transparent);
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 40' preserveAspectRatio='none'%3E%3Cpath d='M4.6 1.8C38 0.6 92 2.6 138 1.2S186 2.2 199.5 1L195.8 38.6C158 39.5 112 37.4 64 38.9S14 38.1 0.5 39.2Z'/%3E%3C/svg%3E")
      0 0 / 100% 100% no-repeat;
    rotate: -0.4deg;
    clip-path: inset(0 100% 0 0);
    animation: wipe var(--wipe-duration) var(--ease-out) var(--wipe-after-rise) forwards;
  }
  @keyframes wipe {
    to {
      clip-path: inset(0 0 0 0);
    }
  }
  .lede {
    font-size: 18px;
    line-height: 1.6;
    color: var(--muted);
    text-wrap: balance;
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
    color: var(--muted);
  }
  .try {
    margin: 16px 0 0;
    font-size: 15px;
  }
  .try a {
    display: inline-flex;
    align-items: center;
    min-height: 32px;
    color: var(--muted);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
  }
  @media (hover: hover) {
    .try a:hover {
      color: var(--ink);
      text-decoration-color: currentColor;
    }
  }
  .eligible {
    margin: 16px 0 0;
    font-size: 14px;
    line-height: 1.5;
    color: var(--muted);
  }

  @media (width < 90rem) {
    .hero {
      grid-template-columns: 1fr;
      gap: 40px;
      justify-items: center;
    }
    .stage {
      --page-width: min(600px, 100cqw - 320px);
      --notes-width: min(320px, 100cqw - var(--page-width) - 88px);
    }
    .copy {
      justify-self: start;
      padding-top: 16px;
    }
  }
  @media (max-width: 52rem) {
    .hero {
      gap: 32px;
      padding: 32px 0 56px;
      justify-items: stretch;
    }
    .stage {
      --page-width: 100cqw;
    }
    .copy {
      padding-top: 0;
    }
  }
  @media (max-width: 40rem) {
    .cta .btn {
      width: 100%;
    }
    .try a {
      min-height: 44px;
    }
  }
</style>
