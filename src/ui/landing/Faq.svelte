<script lang="ts">
  import Icon from '../Icon.svelte';
  import { reveal } from './reveal';
  import { unfold } from './unfold';

  const faq = [
    { q: 'Is it free?', a: 'Yes. Margin is free and open source, and there is no account to make.' },
    {
      q: 'Do my files get uploaded?',
      a: 'No. Your PDFs are never sent to us: Margin works on them right in your browser. The site only counts visits, anonymously and without cookies.',
    },
    {
      q: 'Which papers work?',
      a: 'Papers with numbered question labels, such as “Question 3” or “Q7”. A rule set teaches Margin your school’s format, and you can share it with a link.',
    },
    {
      q: 'What about scanned papers?',
      a: 'Margin can’t read the text on a scan, so it can’t find the questions itself. You can still mark them by hand in the editor.',
    },
  ];
</script>

<section id="faq" class="faq" aria-labelledby="faq-title">
  <h2 id="faq-title" use:reveal>Common questions</h2>
  <div class="qs">
    {#each faq as f (f.q)}
      <details use:unfold>
        <summary>{f.q}<Icon name="chevron-down" size={18} /></summary>
        <p>{f.a}</p>
      </details>
    {/each}
  </div>
</section>

<style>
  .faq {
    display: grid;
    grid-template-columns: 17rem minmax(0, 1fr);
    gap: 32px 48px;
    align-items: start;
    margin-top: 112px;
  }
  .faq h2 {
    margin: 0;
    padding-top: 12px;
  }
  .qs {
    border-top: 1px solid var(--line-strong);
  }
  details {
    box-sizing: border-box;
    border-bottom: 1px solid var(--line);
  }
  summary {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    min-height: 56px;
    padding: 0 4px;
    font: 500 16px/1.35 var(--font-ui);
    cursor: pointer;
    list-style: none;
    border-radius: var(--radius-xs);
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary :global(.icon) {
    flex: none;
    color: var(--muted);
    transition: transform var(--base) var(--ease-out);
  }
  details[open]:not(:global(.closing)) summary :global(.icon) {
    transform: rotate(180deg);
  }
  details p {
    margin: 0;
    padding: 0 4px 20px;
    color: var(--ink-2);
    font-size: 15px;
    line-height: 1.6;
    max-width: 38rem;
  }

  @media (hover: hover) {
    summary:hover :global(.icon) {
      color: var(--ink);
    }
  }
  @media (max-width: 52rem) {
    .faq {
      grid-template-columns: 1fr;
    }
    .faq h2 {
      padding-top: 0;
    }
  }
  @media (max-width: 40rem) {
    .faq {
      margin-top: 64px;
    }
  }
</style>
