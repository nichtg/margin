<script lang="ts">
  import { reveal } from './reveal';

  const steps = [
    { title: 'Drop', body: 'One paper or a whole folder of PDFs.', optional: false },
    { title: 'Edit', body: 'Fix any question Margin split wrong.', optional: true },
    { title: 'Download', body: 'Print it, or write on it on your tablet.', optional: false },
  ];
</script>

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

<style>
  .how {
    margin-top: 96px;
    padding: 64px 48px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    box-shadow: var(--e2);
    text-align: center;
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

  @media (max-width: 52rem) {
    ol {
      grid-template-columns: 1fr;
    }
    ol::before {
      display: none;
    }
  }
  @media (max-width: 40rem) {
    .how {
      margin-top: 64px;
      padding: 48px 24px;
    }
    ol {
      gap: 32px;
    }
  }
</style>
