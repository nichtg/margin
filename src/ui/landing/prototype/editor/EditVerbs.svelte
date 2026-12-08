<!--
  PROTOTYPE, throwaway. Variant "stack-edit-verbs": the "Fix the split" text column as verb-led rows.
  Each row leads with the gesture's verb (serif, like How it works' step titles) and a quieter object,
  with a small pencil-drawn glyph of the gesture in the gutter left of the pad's margin rule.
-->
<script lang="ts">
  import { reveal } from '../../reveal';

  const rows = [
    { glyph: 'drag', verb: 'Drag', object: 'where a question starts or ends' },
    { glyph: 'merge', verb: 'Merge or split', object: 'sub-parts' },
    { glyph: 'discard', verb: 'Discard', object: 'anything that isn’t a question' },
  ] as const;
</script>

<div class="verbs">
  <h2 id="editor-title">Wrong split? Fix it.</h2>
  <ul>
    {#each rows as r, i (r.verb)}
      <li use:reveal={i + 1}>
        <svg class="glyph" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">
          {#if r.glyph === 'drag'}
            <!-- A question boundary with its grip, pulled up or down. -->
            <path class="ctl" d="M2.5 12.3c3-.4 5.6.2 7-.1M14.5 12.2c1.6-.3 4.2.3 7-.2" />
            <rect class="ink" x="9.5" y="10.4" width="5" height="3.4" rx="1.2" />
            <path class="ink" d="M12 8.2V3.3M9.9 5.3 12 3.2l2.1 2.1M12 15.9v4.8M9.9 18.7l2.1 2.1 2.1-2.1" />
          {:else if r.glyph === 'merge'}
            <!-- Two sub-part blocks, and the one block they make together (or come apart from). -->
            <rect class="ctl" x="2" y="4" width="5" height="6.5" rx="1" />
            <rect class="ctl" x="2" y="13.5" width="5" height="6.5" rx="1" />
            <path class="ink" d="M9 12h6M10.8 10.2 9 12l1.8 1.8M13.2 10.2 15 12l-1.8 1.8" />
            <rect class="ctl" x="17" y="4" width="5" height="16" rx="1" />
          {:else}
            <!-- A region of the page, struck through. -->
            <rect class="ctl" x="4" y="5.5" width="16" height="13" rx="1.5" />
            <path class="ctl faint" d="M7 9.5h8.5M7 12h10M7 14.5h6" />
            <path class="ink" d="M2.8 20.6C8.5 15.3 14.8 9 21.2 3.6" />
          {/if}
        </svg>
        <strong>{r.verb}</strong>
        <span class="object">{r.object}</span>
      </li>
    {/each}
  </ul>
</div>

<style>
  h2 {
    font: 500 30px/1.2 var(--font-display);
    letter-spacing: -0.01em;
    margin: 0 0 24px;
  }
  /* Ruled rows like How it works: the glyph sits in a 48px gutter left of the pad's margin rule; the
     verb leads each row and its object sits under it, so the three verbs scan down one edge. */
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
    left: 47px;
    top: -16px;
    bottom: -16px;
    border-left: 1px solid var(--margin-rule);
  }
  li {
    display: grid;
    grid-template-columns: 48px minmax(0, 1fr);
    grid-template-areas:
      'glyph verb'
      'glyph object';
    row-gap: 2px;
    padding: 14px 0 13px;
    border-bottom: 1px solid var(--rule);
  }
  .glyph {
    grid-area: glyph;
    align-self: center;
    justify-self: center;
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
  .glyph .ctl {
    stroke: var(--control);
  }
  .glyph .faint {
    stroke-width: 1;
    opacity: 0.7;
  }
  .glyph .ink {
    stroke: var(--ink-2);
  }
  strong {
    grid-area: verb;
    padding-left: 20px;
    font: 600 18px/1.3 var(--font-display);
    color: var(--ink);
  }
  .object {
    grid-area: object;
    padding-left: 20px;
    font-size: 15px;
    line-height: 1.5;
    color: var(--muted);
  }

  /* Narrow: a 40px gutter, as How it works uses at this width. */
  @media (max-width: 40rem) {
    h2 {
      font-size: 26px;
    }
    ul::before {
      left: 39px;
    }
    li {
      grid-template-columns: 40px minmax(0, 1fr);
    }
    strong,
    .object {
      padding-left: 14px;
    }
  }
</style>
