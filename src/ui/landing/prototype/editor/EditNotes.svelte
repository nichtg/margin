<!--
  PROTOTYPE, throwaway. "Fix the split" text column as margin notes in the hero's voice: numbered
  page-circle pins, an italic serif title and body, and (desktop only) a dashed leader from each
  title toward the editor demo. The aside closes the stack as an unnumbered footnote.
-->
<script lang="ts">
  import { reveal } from '../../reveal';

  const points = [
    { title: 'Move a boundary.', body: 'Drag where a question starts or ends.' },
    { title: 'Merge or split.', body: 'Join sub-parts into one question, or pull them apart.' },
    { title: 'Discard the rest.', body: 'Headers, instructions, anything that isn’t a question.' },
  ];
</script>

<div class="enotes">
  <h2 id="editor-title">Margin got a question wrong? Fix the split.</h2>
  <ol aria-label="What you can fix">
    {#each points as p, i (p.title)}
      <li use:reveal={i + 1}>
        <span class="pin" aria-hidden="true">{i + 1}</span>
        <p><strong>{p.title}</strong> {p.body}</p>
      </li>
    {/each}
  </ol>
  <p class="foot" use:reveal={4}>Optional. Margin never changes what’s on the page itself.</p>
</div>

<style>
  h2 {
    font: 500 30px/1.2 var(--font-display);
    letter-spacing: -0.01em;
    margin: 0 0 32px;
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 28px;
  }
  li {
    display: grid;
    grid-template-columns: 20px 1fr;
    gap: 12px;
    align-items: start;
  }
  /* The hero's page-circle numeral. */
  .pin {
    box-sizing: border-box;
    width: 20px;
    height: 20px;
    display: inline-grid;
    place-items: center;
    border-radius: 50%;
    border: 1px solid var(--control);
    background: var(--paper);
    color: var(--ink-2);
    font: italic 500 12.5px/1 var(--font-display);
  }
  p {
    margin: -3px 0 0;
    font: italic 400 15px/1.5 var(--font-display);
    color: var(--ink-2);
  }
  strong {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 4px;
    font: italic 500 18px/1.3 var(--font-display);
    color: var(--ink);
  }
  /* A short dashed leader off each title, pointing at the demo, like the hero's. */
  strong::after {
    content: '';
    flex: 1;
    height: 1px;
    background: repeating-linear-gradient(
      to right,
      color-mix(in srgb, var(--control) 80%, transparent) 0 3px,
      transparent 3px 6px
    );
  }
  /* The aside: an unnumbered footnote under the notes, hung on the same text line. */
  .foot {
    margin: 28px 0 0 32px;
    padding-top: 14px;
    border-top: 1px solid var(--line);
    font: italic 400 15px/1.5 var(--font-display);
    color: var(--muted);
  }
  @media (max-width: 52rem) {
    strong::after {
      display: none;
    }
    ol {
      gap: 24px;
    }
  }
</style>
