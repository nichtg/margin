<!-- PROTOTYPE: the three editor fixes as a flat tool tray, one outline split by hairlines. -->
<script lang="ts">
  const tools = [
    { id: 'drag', name: 'Drag', caption: 'a question’s start or end' },
    { id: 'merge', name: 'Merge / Split', caption: 'sub-parts like (a) and (b)' },
    { id: 'discard', name: 'Discard', caption: 'anything that isn’t a question' },
  ] as const;
</script>

<div class="tools-copy">
  <h2 id="editor-title">Margin got a question wrong? Fix the split.</h2>
  <ul class="tray">
    {#each tools as t (t.id)}
      <li>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          {#if t.id === 'drag'}
            <!-- a boundary line with a grip, moved up or down -->
            <path d="M2.5 12h19" stroke-dasharray="2.5 2" />
            <path d="M12 2.5v6.5M8.5 6 12 2.5 15.5 6M12 21.5V15M8.5 18 12 21.5 15.5 18" />
          {:else if t.id === 'merge'}
            <!-- two sub-part blocks meeting at a seam -->
            <rect x="4" y="3.5" width="16" height="7" rx="1" />
            <rect x="4" y="13.5" width="16" height="7" rx="1" />
            <path d="M2 12h3M19 12h3" />
          {:else}
            <!-- a region struck through -->
            <rect x="4" y="4" width="16" height="16" rx="1" stroke-dasharray="2.5 2" />
            <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" />
          {/if}
        </svg>
        <strong>{t.name}</strong>
        <span>{t.caption}</span>
      </li>
    {/each}
  </ul>
  <p class="aside">Optional. Margin never changes what’s on the page itself.</p>
</div>

<style>
  h2 {
    margin: 0 0 24px;
    font: 500 30px/1.2 var(--font-display);
    letter-spacing: -0.01em;
  }
  .tray {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin: 0;
    padding: 0;
    list-style: none;
    border: 1px solid var(--line-strong);
    border-radius: 3px;
  }
  .tray li {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 18px 18px 20px;
  }
  .tray li + li {
    border-left: 1px solid var(--line);
  }
  svg {
    width: 24px;
    height: 24px;
    margin-bottom: 10px;
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.25;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  strong {
    font: 600 18px/1.3 var(--font-display);
    color: var(--ink);
  }
  span {
    text-wrap: balance;
    font-size: 14px;
    line-height: 1.45;
    color: var(--muted);
  }
  .aside {
    margin: 16px 0 0;
    font: italic 15px/1.5 var(--font-display);
    color: var(--ink-2);
  }

  @media (max-width: 40rem) {
    h2 {
      font-size: 26px;
    }
    .tray {
      grid-template-columns: 1fr;
    }
    .tray li {
      display: grid;
      grid-template-columns: 24px 1fr;
      grid-template-areas:
        'glyph name'
        'glyph caption';
      column-gap: 16px;
      row-gap: 2px;
      padding: 14px 16px;
    }
    .tray li + li {
      border-left: 0;
      border-top: 1px solid var(--line);
    }
    svg {
      grid-area: glyph;
      align-self: center;
      margin: 0;
    }
    strong {
      grid-area: name;
      font-size: 17px;
    }
    span {
      grid-area: caption;
    }
  }
</style>
