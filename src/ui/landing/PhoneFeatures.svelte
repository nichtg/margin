<script lang="ts">
  import { notes } from './marginNotes';
  import { phoneHeroVariant } from './phoneHeroPrototype';

  const WORKING_SPACE_NOTE = 1;
  const GLYPHS = ['share', 'batch', 'private'] as const;
  const workingSpaceNote = notes[WORKING_SPACE_NOTE];
  const listed = notes.filter((note) => note !== workingSpaceNote).map((note, i) => ({ ...note, glyph: GLYPHS[i] }));
</script>

<ul class="features {$phoneHeroVariant}" aria-label="Features">
  <li class="heard">{workingSpaceNote.title} {workingSpaceNote.body}</li>
  {#each listed as feature (feature.title)}
    <li>
      {#if $phoneHeroVariant === 'C'}
        <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">
          {#if feature.glyph === 'share'}
            <rect x="2.5" y="4" width="10" height="13" rx="1.2" />
            <path class="faint" d="M5 8h5M5 11h5" />
            <path class="gesture" d="M11 20h10M18.2 17.2 21 20l-2.8 2.8" />
          {:else if feature.glyph === 'batch'}
            <path d="M7 5.5V3h13.5v14H18M4.5 8V5.5H18v14h-2.5" />
            <rect x="2" y="8" width="13.5" height="14" rx="1" />
            <path class="gesture" d="M8.8 11v7M6.2 15.6l2.6 2.6 2.6-2.6" />
          {:else}
            <rect x="2" y="4" width="20" height="13.5" rx="1.5" />
            <path d="M8 21h8" />
            <path class="gesture" d="M9.2 10.3h5.6v4H9.2zM10.3 10.3V9a1.7 1.7 0 0 1 3.4 0v1.3" />
          {/if}
        </svg>
      {/if}
      <strong>{feature.title}</strong>
      <span class="body">{feature.body}</span>
    </li>
  {/each}
</ul>

<style>
  .features {
    display: none;
  }
  @media (max-width: 52rem) {
    .features {
      display: block;
      list-style: none;
      margin: 28px 0 0;
      padding: 0;
    }
    .heard {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    strong {
      font: italic 500 18px/1.35 var(--font-display);
      color: var(--ink);
    }
    .body {
      font: italic 400 15px/1.5 var(--font-display);
      color: var(--ink-2);
    }

    .A li:not(.heard) {
      padding: 14px 0;
      border-bottom: 1px solid var(--line);
    }
    .A {
      border-top: 1px solid var(--line-strong);
    }
    .A strong,
    .A .body {
      display: block;
    }
    .A .body {
      margin-top: 4px;
    }

    .B li:not(.heard) {
      display: grid;
      grid-template-columns: 2fr 3fr;
      gap: 18px;
      align-items: baseline;
      padding: 14px 0;
      border-top: 1px solid var(--line);
    }
    .B strong {
      font-size: 17px;
    }
    .B .body {
      font: 400 15px/1.5 var(--font-ui);
      color: var(--muted);
    }

    .C {
      display: grid;
      gap: 24px;
    }
    .C li:not(.heard) {
      display: grid;
      grid-template-columns: 28px 1fr;
      gap: 3px 16px;
      align-content: start;
    }
    .C svg {
      grid-row: 1 / 3;
      margin-top: 1px;
      fill: none;
      stroke: var(--control);
      stroke-width: 1.25;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .C .gesture {
      stroke: var(--ink-2);
    }
    .C .faint {
      opacity: 0.7;
    }
  }
  @media (min-width: 40.01rem) and (max-width: 52rem) {
    .C {
      grid-template-columns: repeat(3, 1fr);
    }
  }
</style>
