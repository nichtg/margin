<script lang="ts">
  import { onMount } from 'svelte';
  import { centreInk } from './centreInk';
  import { FINAL_CTA_ID, HERO_CTA_ID, MAIN_ID, TOOL } from './links';

  const NAV_HEIGHT_PX = 72;

  let solid = $state(false);
  onMount(() => {
    const ctaInView: Record<string, boolean> = {};
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) ctaInView[entry.target.id] = entry.isIntersecting;
        solid = !Object.values(ctaInView).some(Boolean);
      },
      { rootMargin: `-${NAV_HEIGHT_PX}px 0px 0px 0px` },
    );
    for (const id of [HERO_CTA_ID, FINAL_CTA_ID]) {
      const cta = document.getElementById(id);
      if (cta) observer.observe(cta);
    }
    return () => observer.disconnect();
  });
</script>

<a class="skip" href="#{MAIN_ID}">Skip to content</a>
<header class="nav">
  <a class="brand" href="#top"><span class="mark" aria-hidden="true"><span class="glyph" use:centreInk>M</span></span>Margin</a>
  <nav aria-label="Main">
    <a href="#features">Features</a>
    <a href="#how-it-works">How it works</a>
    <a href="#faq">FAQ</a>
    <a class="btn small cta" class:solid href={TOOL}
      >Make<span class="long"> a worksheet</span><span class="short" aria-hidden="true"> one</span></a
    >
  </nav>
</header>

<style>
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
    background: linear-gradient(to right, var(--accent-hover) 3px, var(--accent) 3px);
    color: var(--accent-ink);
    border-radius: 4px 9px 9px 4px;
    font-size: 17px;
    line-height: 32px;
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
  .skip {
    position: absolute;
    z-index: 6;
    top: 16px;
    left: 16px;
    translate: 0 -200%;
    padding: 8px 16px;
    background: var(--paper);
    color: var(--ink);
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-xs);
  }
  .skip:focus {
    translate: none;
  }
  .cta {
    margin-left: 8px;
    line-height: 1;
  }
  .cta:not(.solid) {
    --outline: color-mix(in srgb, var(--accent) 75%, var(--bg));
    background-color: transparent;
    border-color: var(--outline);
    box-shadow: inset 0 0 0 0.5px var(--outline);
    color: var(--accent);
  }
  .cta.solid {
    transition-duration: var(--base);
    transition-timing-function: var(--ease-out);
  }
  .short {
    display: none;
  }

  @media (hover: hover) {
    nav a:not(.btn):hover {
      color: var(--ink);
    }
    .cta:not(.solid):hover {
      background-color: color-mix(in srgb, var(--accent) 6%, transparent);
      border-color: var(--accent);
      color: var(--accent);
      box-shadow: inset 0 0 0 0.5px var(--accent);
    }
  }
  @media (max-width: 40rem) {
    .nav {
      height: 64px;
    }
    nav a:not(.btn) {
      display: none;
    }
  }
  @media (max-width: 22.5rem) {
    .long {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .short {
      display: inline;
    }
  }
</style>
