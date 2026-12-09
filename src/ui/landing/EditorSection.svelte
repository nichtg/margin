<script lang="ts">
  import EditorDemo from './EditorDemo.svelte';
  import { reveal } from './reveal';

  const fixes = [
    { glyph: 'drag', verb: 'Drag', object: 'where a question starts or ends' },
    { glyph: 'merge', verb: 'Merge or split', object: 'sub-parts' },
    { glyph: 'discard', verb: 'Discard', object: 'anything that isn’t a question' },
  ] as const;
</script>

<section id="editor" class="showcase" aria-labelledby="editor-title">
  <div class="fixes">
    <h2 id="editor-title" use:reveal>Wrong split? Fix it.</h2>
    <ul>
      {#each fixes as f, i (f.verb)}
        <li use:reveal={i + 1}>
          <svg class="glyph" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">
            {#if f.glyph === 'drag'}
              <path class="structure" d="M2.5 12.3c3-.4 5.6.2 7-.1M14.5 12.2c1.6-.3 4.2.3 7-.2" />
              <rect class="gesture" x="9.5" y="10.4" width="5" height="3.4" rx="1.2" />
              <path class="gesture" d="M12 8.2V3.3M9.9 5.3 12 3.2l2.1 2.1M12 15.9v4.8M9.9 18.7l2.1 2.1 2.1-2.1" />
            {:else if f.glyph === 'merge'}
              <rect class="structure" x="2" y="4" width="5" height="6.5" rx="1" />
              <rect class="structure" x="2" y="13.5" width="5" height="6.5" rx="1" />
              <path class="gesture" d="M9 12h6M10.8 10.2 9 12l1.8 1.8M13.2 10.2 15 12l-1.8 1.8" />
              <rect class="structure" x="17" y="4" width="5" height="16" rx="1" />
            {:else}
              <rect class="structure" x="4" y="5.5" width="16" height="13" rx="1.5" />
              <path class="structure faint" d="M7 9.5h8.5M7 12h10M7 14.5h6" />
              <path class="gesture" d="M2.8 20.6C8.5 15.3 14.8 9 21.2 3.6" />
            {/if}
          </svg>
          <strong>{f.verb}</strong>
          <span class="object">{f.object}</span>
        </li>
      {/each}
    </ul>
  </div>
  <div use:reveal={1}><EditorDemo /></div>
</section>

<style>
  .showcase {
    --gutter: 48px;
    --rule: color-mix(in srgb, var(--accent) 14%, transparent);
    --margin-rule: color-mix(in srgb, var(--warn) 32%, transparent);
    display: grid;
    grid-template-columns: 1fr 1.1fr;
    gap: 64px;
    align-items: center;
    margin-top: 112px;
  }
  .fixes h2 {
    text-align: left;
    margin-bottom: 24px;
    white-space: nowrap;
  }
  ul {
    position: relative;
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--rule);
  }
  ul::before {
    content: '';
    position: absolute;
    left: calc(var(--gutter) - 1px);
    top: -16px;
    bottom: -16px;
    border-left: 1px solid var(--margin-rule);
  }
  li {
    display: grid;
    grid-template-columns: var(--gutter) minmax(0, 1fr);
    grid-template-areas:
      'glyph verb'
      'glyph object';
    column-gap: 20px;
    row-gap: 2px;
    padding: 14px 0 13px;
    border-bottom: 1px solid var(--rule);
  }
  .glyph {
    grid-area: glyph;
    place-self: center;
    margin-left: -2px;
    overflow: visible;
  }
  .glyph path,
  .glyph rect {
    fill: none;
    stroke-width: 1.25;
    vector-effect: non-scaling-stroke;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .structure {
    stroke: var(--control);
  }
  .faint {
    stroke-width: 1;
    opacity: 0.7;
  }
  .gesture {
    stroke: var(--ink-2);
  }
  strong {
    grid-area: verb;
    font: 600 18px/1.3 var(--font-display);
    color: var(--ink);
  }
  .object {
    grid-area: object;
    font-size: 15px;
    line-height: 1.5;
    color: var(--muted);
  }

  @media (max-width: 52rem) {
    .showcase {
      grid-template-columns: 1fr;
      gap: 32px;
      margin-top: 72px;
    }
  }
  @media (max-width: 40rem) {
    .showcase {
      --gutter: 40px;
    }
    li {
      column-gap: 14px;
    }
  }
</style>
