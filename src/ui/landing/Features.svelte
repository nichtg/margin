<script lang="ts">
  import Icon, { type IconName } from '../Icon.svelte';
  import { reveal } from './reveal';

  const features: { icon: IconName; title: string; body: string }[] = [
    { icon: 'space', title: 'Space to work', body: 'Under every question and sub-part.' },
    { icon: 'device', title: 'We never see your PDFs', body: 'Margin works on them right in your browser, so they’re never sent to us.' },
    { icon: 'stack', title: 'A whole semester at once', body: 'Up to 100 papers in one batch, one ZIP.' },
    { icon: 'tune', title: 'Fits your course', body: 'Rule sets learn your school’s format.' },
  ];
</script>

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

<style>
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

  @media (max-width: 72rem) {
    .features {
      grid-template-columns: repeat(2, 1fr);
    }
  }
  @media (max-width: 40rem) {
    .features {
      grid-template-columns: 1fr;
      gap: 16px;
      padding-bottom: 64px;
    }
  }
</style>
