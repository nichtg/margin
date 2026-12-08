<!-- PROTOTYPE: the fix-the-split points set as a question's sub-parts, (a) (b) (c) hung left of the
     pad's margin rule, on ruled rows: a sibling of "How it works", lettered where that one is numbered. -->
<script lang="ts">
  import { reveal } from '../../reveal';

  const parts = [
    { label: 'a', title: 'Move a boundary', body: 'Drag where a question starts or ends.' },
    { label: 'b', title: 'Merge or split', body: 'Join sub-parts Margin split apart, or split ones it joined.' },
    { label: 'c', title: 'Discard', body: 'Drop headers, instructions, anything that isn’t a question.' },
  ];
</script>

<div class="parts-copy">
  <h2 id="editor-title">Margin got a question wrong? Fix the split.</h2>
  <ol class="parts">
    {#each parts as p, i (p.label)}
      <li use:reveal={i + 1}>
        <span class="tag" aria-hidden="true">({p.label})</span>
        <strong>{p.title}</strong>
        <span class="body">{p.body}</span>
      </li>
    {/each}
  </ol>
  <p class="foot">Optional. Margin never changes what’s on the page itself.</p>
</div>

<style>
  h2 {
    margin: 0 0 32px;
    font: 500 30px/1.2 var(--font-display);
    letter-spacing: -0.01em;
  }

  /* Ruled rows with the label left of the margin rule, as in "How it works". The rule runs past
     the first and last hairline, like a pad's. */
  .parts {
    position: relative;
    margin: 0;
    padding: 0;
    list-style: none;
    border-top: 1px solid var(--rule);
  }
  .parts::before {
    content: '';
    position: absolute;
    left: 47px;
    top: -20px;
    bottom: -20px;
    border-left: 1px solid var(--margin-rule);
  }
  li {
    display: grid;
    grid-template-columns: 48px minmax(0, 1fr);
    grid-template-areas:
      'tag title'
      '. body';
    align-items: baseline;
    row-gap: 4px;
    padding: 18px 0 16px;
    border-bottom: 1px solid var(--rule);
  }
  .tag {
    grid-area: tag;
    padding-right: 14px;
    text-align: right;
    font: 500 17px/1 var(--font-display);
    color: var(--ink-2);
  }
  strong {
    grid-area: title;
    padding-left: 20px;
    font: 600 18px/1.3 var(--font-display);
    color: var(--ink);
  }
  .body {
    grid-area: body;
    padding-left: 20px;
    font-size: 15px;
    line-height: 1.5;
    color: var(--muted);
  }

  /* The footnote sits past the rule's tail, indented to the text so the gutter stays clear. */
  .foot {
    margin: 32px 0 0;
    padding-left: 68px;
    font: italic 15px/1.5 var(--font-display);
    color: var(--ink-2);
  }

  @media (max-width: 40rem) {
    h2 {
      font-size: 26px;
      margin-bottom: 24px;
    }
    .parts::before {
      left: 39px;
    }
    li {
      grid-template-columns: 40px minmax(0, 1fr);
      padding: 16px 0 14px;
    }
    .tag {
      padding-right: 12px;
    }
    strong,
    .body {
      padding-left: 14px;
    }
    .foot {
      padding-left: 54px;
    }
  }
</style>
