<script lang="ts">
  import EditorSection from './EditorSection.svelte';
  import Faq from './Faq.svelte';
  import FinalCta from './FinalCta.svelte';
  import Footer from './Footer.svelte';
  import Hero from './Hero.svelte';
  import HowItWorks from './HowItWorks.svelte';
  import { MAIN_ID } from './links';
  import Nav from './Nav.svelte';
  import WorksheetInUse from './WorksheetInUse.svelte';
</script>

<div class="landing">
  <Nav />
  <main id={MAIN_ID} tabindex="-1">
    <Hero />
    <HowItWorks />
    <EditorSection />
    <Faq />
    <WorksheetInUse />
    <FinalCta />
  </main>
  <Footer />
</div>

<style>
  .landing {
    --nav-height: 72px;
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
  main :global([id]) {
    scroll-margin-top: calc(var(--nav-height) + 16px);
  }
  :global(.landing h2) {
    font: 500 32px/1.2 var(--font-display);
    letter-spacing: -0.01em;
    margin: 0 0 48px;
  }

  @media (max-width: 40rem) {
    .landing {
      --nav-height: 64px;
      padding: 0 20px 48px;
    }
    :global(.landing h2) {
      font-size: 26px;
      margin-bottom: 32px;
    }
  }
</style>
