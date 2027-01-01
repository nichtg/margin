<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';
  import Icon from '../Icon.svelte';
  import AnnotatedPage from './AnnotatedPage.svelte';
  import { highlighter } from './highlighter';
  import { HERO_CTA_ID, SAMPLE_PAPER, TOOL } from './links';
  import type { PaperMode } from './paper';

  const PHONE_LAYOUT = '(max-width: 52rem)';
  const FIRST_FLIP_MS = 2800;
  const FLIP_EVERY_MS = 5200;
  const SEEN_FRACTION = 0.5;

  const phoneLayout = new MediaQuery(PHONE_LAYOUT);
  let mode = $state<PaperMode>('source');
  let picked = $state(false);
  let picture = $state<HTMLElement>();

  $effect(() => {
    if (picked || !picture) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      mode = 'worksheet';
      return;
    }
    return phoneLayout.current ? flipOnceSeen(picture) : keepFlipping();
  });

  function keepFlipping() {
    const flip = () => (mode = mode === 'source' ? 'worksheet' : 'source');
    let loop: ReturnType<typeof setInterval> | undefined;
    const first = setTimeout(() => {
      flip();
      loop = setInterval(flip, FLIP_EVERY_MS);
    }, FIRST_FLIP_MS);
    return () => {
      clearTimeout(first);
      clearInterval(loop);
    };
  }

  function flipOnceSeen(target: HTMLElement) {
    let wait: ReturnType<typeof setTimeout> | undefined;
    const startWait = () => (wait = setTimeout(() => (mode = 'worksheet'), FIRST_FLIP_MS));
    const stopWatching = whenSeen(target, startWait);
    return () => {
      stopWatching();
      clearTimeout(wait);
    };
  }

  function whenSeen(target: HTMLElement, onSeen: () => void) {
    if (typeof IntersectionObserver !== 'function') {
      onSeen();
      return () => {};
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.intersectionRatio >= SEEN_FRACTION)) return;
        observer.disconnect();
        onSeen();
      },
      { threshold: SEEN_FRACTION },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }

  function pick(choice: PaperMode) {
    picked = true;
    mode = choice;
  }
</script>

<section class="hero" id="top" aria-labelledby="hero-title">
  <div class="copy">
    <h1 id="hero-title" class="rise" style:--i="0">Room to think, under <span class="hl" use:highlighter>every&nbsp;question.</span></h1>
    <p class="lede rise" style:--i="1">Turn past-year papers and tutorials into worksheets you can write on.</p>
    <div class="cta rise" style:--i="2">
      <a class="btn" id={HERO_CTA_ID} href={TOOL}>Make a worksheet <Icon name="arrow-right" size={18} /></a>
      <span class="private"><Icon name="lock" size={16} />Free, no account.</span>
    </div>
    <p class="try rise" style:--i="3"><a href={SAMPLE_PAPER}>Try it with a sample paper</a></p>
  </div>

  <div class="stage rise" style:--i="1">
    <AnnotatedPage {mode} onpick={pick} bind:picture />
  </div>
</section>

<style>
  .hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 48px;
    align-items: start;
    padding: 24px 0 64px;
  }
  .stage {
    --page-width: clamp(520px, 43vw - 20px, 600px);
    --notes-width: 232px;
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
    --band-top: 0.2em;
    --band-height: 0.86em;
    --wash: 58%;
    --wash-edge: 26%;
    --wipe-after-rise: 900ms;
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
        color-mix(in srgb, var(--highlight) var(--wash-edge), transparent),
        transparent 14%,
        transparent 86%,
        color-mix(in srgb, var(--highlight) var(--wash-edge), transparent)
      ),
      color-mix(in srgb, var(--highlight) var(--wash), transparent);
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 40' preserveAspectRatio='none'%3E%3Cpath d='M5 1.6C40 0.4 88 2.4 140 1.1S188 2 199.4 0.9L195.6 38.7C160 39.6 110 37.6 62 39S12 38.3 0.6 39.3Z'/%3E%3C/svg%3E")
      0 0 / 100% 100% no-repeat;
    rotate: -0.4deg;
    clip-path: inset(0 100% 0 0);
    animation: wipe 800ms var(--ease-out) var(--wipe-after-rise) forwards;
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
  .try {
    margin: 16px 0 0;
    font-size: 15px;
    line-height: 24px;
  }
  .try a {
    display: inline-block;
    padding: 10px 0;
    margin: -10px 0;
    color: var(--ink);
    text-underline-offset: 3px;
    text-decoration-color: var(--line-strong);
    border-radius: var(--radius-xs);
    transition: text-decoration-color var(--fast);
  }
  @media (hover: hover) {
    .try a:hover {
      text-decoration-color: currentColor;
    }
  }
  .private {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    color: var(--muted);
  }

  @media (max-width: 82rem) {
    .hero {
      grid-template-columns: 1fr;
      gap: 40px;
      justify-items: center;
    }
    .stage {
      --page-width: min(600px, (100vw - 64px) * 0.62);
      --notes-width: min(280px, (100vw - 64px) * 0.3);
    }
    .copy {
      justify-self: start;
      max-width: 40rem;
      padding-top: 16px;
    }
    h1 {
      font-size: clamp(40px, 5vw, 56px);
    }
  }
  @media (max-width: 52rem) {
    .hero {
      gap: 32px;
      padding: 32px 0 56px;
      justify-items: stretch;
    }
    .copy {
      padding-top: 0;
    }
  }
  @media (max-width: 40rem) {
    .cta .btn {
      width: 100%;
    }
    .lede {
      font-size: 17px;
    }
  }
</style>
