<script lang="ts">
  import EditorSection from './EditorSection.svelte';
  import Faq from './Faq.svelte';
  import FinalCta from './FinalCta.svelte';
  import Footer from './Footer.svelte';
  import Hero from './Hero.svelte';
  import HowItWorks from './HowItWorks.svelte';
  import Nav from './Nav.svelte';
  import ReadyToWrite from './ReadyToWrite.svelte';
</script>

<div class="landing">
  <Nav />
  <main>
    <Hero />
    <HowItWorks />
    <ReadyToWrite />
    <EditorSection />
    <Faq />
    <FinalCta />
  </main>
  <Footer />
</div>

<style>
  .landing {
    max-width: 86rem;
    margin: 0 auto;
    padding: 0 32px 64px;
  }
  main {
    display: block;
  }
  main > :global(:where(:not(.hero))) {
    max-width: 72rem;
    margin-inline: auto;
  }
  :global(.landing h2) {
    font: 500 32px/1.2 var(--font-display);
    letter-spacing: -0.01em;
    margin: 0 0 48px;
  }
  :global(.landing .line-drawing) {
    fill: none;
    stroke: var(--control);
    stroke-width: 1.25;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  :global(.landing .line-drawing .gesture) {
    stroke: var(--ink-2);
  }
  :global(.landing .line-drawing .faint) {
    opacity: 0.7;
  }

  @media (max-width: 40rem) {
    .landing {
      padding: 0 20px 48px;
    }
    :global(.landing h2) {
      font-size: 26px;
      margin-bottom: 32px;
    }
  }
  .landing :global(.btn) {
    --settle: 320ms cubic-bezier(0.33, 0, 0.2, 1);
    background: var(--accent);
    box-shadow: inset 0 1px 0 color-mix(in srgb, var(--accent-ink) 14%, transparent);
    transition:
      background-color var(--settle),
      border-color var(--settle),
      color var(--settle),
      box-shadow var(--settle);
  }
  .landing :global(.btn:active:not(:disabled)) {
    background: var(--accent-hover);
    box-shadow: var(--inset);
    transition-duration: var(--fast);
  }

  @media (hover: hover) {
    .landing :global(.btn:hover:not(:disabled)) {
      background: var(--accent-hover);
      border-color: var(--accent-hover);
      box-shadow:
        inset 0 1px 0 color-mix(in srgb, var(--accent-ink) 14%, transparent),
        var(--e2);
      transform: none;
      transition-duration: var(--base);
      transition-timing-function: var(--ease-out);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .landing :global(.btn) {
      transition-property: background-color, border-color, color !important;
      transition-duration: var(--base) !important;
    }
  }
  @media (hover: hover) and (prefers-reduced-motion: reduce) {
    .landing :global(.btn:hover:not(:disabled)) {
      box-shadow: inset 0 1px 0 color-mix(in srgb, var(--accent-ink) 14%, transparent);
    }
  }
</style>
