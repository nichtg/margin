<script lang="ts">
  import Icon from '../Icon.svelte';
  import { reveal } from './reveal';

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
      <details>
        <summary>{f.q}<Icon name="chevron-down" size={18} /></summary>
        <p>{f.a}</p>
      </details>
    {/each}
  </div>
</section>

<style>
  .faq {
    max-width: 44rem;
    margin: 96px auto 0;
  }
  .faq h2 {
    text-align: center;
    margin-bottom: 32px;
  }
  .qs {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--e1);
  }
  details + details {
    border-top: 1px solid var(--line);
  }
  summary {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    min-height: 56px;
    padding: 0 24px;
    font: 600 17px/1.3 var(--font-display);
    cursor: pointer;
    list-style: none;
    border-radius: var(--radius);
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary :global(.icon) {
    color: var(--muted);
    transition: transform var(--base) var(--ease-out);
  }
  details[open] summary :global(.icon) {
    transform: rotate(180deg);
  }
  details p {
    margin: 0;
    padding: 0 24px 24px;
    color: var(--muted);
    font-size: 15px;
    line-height: 1.6;
    max-width: 36rem;
  }

  @media (hover: hover) {
    summary:hover :global(.icon) {
      color: var(--ink);
    }
  }

  @media (max-width: 40rem) {
    .faq {
      margin-top: 64px;
    }
    summary {
      padding: 0 16px;
    }
    details p {
      padding: 0 16px 16px;
    }
  }
</style>
