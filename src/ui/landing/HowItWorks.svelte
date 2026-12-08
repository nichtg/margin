<script lang="ts">
  import { reveal } from './reveal';

  const steps = [
    { title: 'Drop', body: 'One paper or a whole folder of PDFs.', optional: false },
    { title: 'Edit', body: 'Fix any question Margin split wrong.', optional: true },
    { title: 'Download', body: 'Print it, or write on it on your tablet.', optional: false },
  ];
</script>

<section id="how-it-works" class="how" aria-labelledby="how-title">
  <h2 id="how-title" use:reveal>How it works</h2>
  <ol>
    {#each steps as s, i (s.title)}
      <li class="step" use:reveal={i + 1}>
        <span class="n" aria-hidden="true">{i + 1}</span>
        <strong>{s.title}</strong>
        {#if s.optional}<em class="opt">optional</em>{/if}
        <span class="body">{s.body}</span>
      </li>
    {/each}
  </ol>
</section>

<style>
  .how {
    --rule: color-mix(in srgb, var(--accent) 14%, transparent);
    --margin-rule: color-mix(in srgb, var(--warn) 32%, transparent);
    --numeral-column: 48px;
    display: grid;
    grid-template-columns: 15rem 1fr;
    gap: 24px 64px;
    align-items: start;
    margin-top: 112px;
  }
  .how h2 {
    margin: 0;
    padding-top: 8px;
  }
  ol {
    position: relative;
    margin: 0;
    padding: 0;
    list-style: none;
    border-top: 1px solid var(--rule);
  }
  ol::before {
    content: '';
    position: absolute;
    top: -24px;
    bottom: -24px;
    left: calc(var(--numeral-column) - 1px);
    border-left: 1px solid var(--margin-rule);
  }
  .step {
    display: grid;
    grid-template-columns: var(--numeral-column) 8.5rem 1fr auto;
    grid-template-areas: 'n title body opt';
    align-items: baseline;
    min-height: 64px;
    padding-top: 20px;
    box-sizing: border-box;
    border-bottom: 1px solid var(--rule);
    font-size: 15px;
    line-height: 1.5;
  }
  .n {
    grid-area: n;
    padding-right: 14px;
    text-align: right;
    font: italic 500 20px/1 var(--font-display);
    color: var(--ink-2);
  }
  .step strong {
    grid-area: title;
    padding-left: 20px;
    font: 600 18px/1.3 var(--font-display);
    letter-spacing: -0.01em;
    color: var(--ink);
  }
  .body {
    grid-area: body;
    color: var(--muted);
  }
  .opt {
    grid-area: opt;
    padding-left: 16px;
    font: italic 400 15px/1.5 var(--font-display);
    color: var(--ink-2);
  }

  @media (max-width: 52rem) {
    .how {
      grid-template-columns: 1fr;
    }
  }
  @media (max-width: 40rem) {
    .how {
      --numeral-column: 40px;
      margin-top: 72px;
    }
    .step {
      grid-template-columns: var(--numeral-column) 1fr auto;
      grid-template-areas:
        'n title opt'
        '. body body';
      padding: 16px 0 14px;
    }
    .n {
      padding-right: 12px;
    }
    .step strong,
    .body {
      padding-left: 14px;
    }
  }
</style>
