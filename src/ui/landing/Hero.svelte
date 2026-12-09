<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from '../Icon.svelte';
  import { TOOL } from './links';
  import PaperPage from './PaperPage.svelte';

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
</script>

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
    <div class="pill" class:right={mode === 'worksheet'} role="group" aria-label="Show the paper as">
      <span class="knob" aria-hidden="true"></span>
      <button type="button" class:on={mode === 'source'} aria-pressed={mode === 'source'} onclick={() => pick('source')}>Source PDF</button>
      <button type="button" class:on={mode === 'worksheet'} aria-pressed={mode === 'worksheet'} onclick={() => pick('worksheet')}
        >Worksheet</button
      >
    </div>
  </div>
</section>

<style>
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
    letter-spacing: -0.02em;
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
  .private :global(.icon) {
    color: var(--ok);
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


  @media (hover: hover) {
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
  }

  @media (max-width: 52rem) {
    .hero {
      grid-template-columns: 1fr;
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
    .hero {
      padding-top: 40px;
    }
    .cta .btn {
      width: 100%;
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
