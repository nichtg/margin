<script lang="ts">
  import EditorDemo from './EditorDemo.svelte';
  import { reveal } from './reveal';

  const editorPoints = ['Drag where a question starts or ends', 'Merge or split sub-parts', 'Discard anything that isn’t a question'];
</script>

<section id="editor" class="showcase" aria-labelledby="editor-title">
  <div class="scopy" use:reveal>
    <h2 id="editor-title">If Margin splits a question wrong, you can fix it.</h2>
    <ul>
      {#each editorPoints as p (p)}
        <li>{p}</li>
      {/each}
    </ul>
    <p class="aside">Optional. Margin never changes what’s on the page itself.</p>
  </div>
  <div use:reveal={1}><EditorDemo /></div>
</section>

<style>
  .showcase {
    display: grid;
    grid-template-columns: 1fr 1.1fr;
    gap: 64px;
    align-items: center;
  }
  .scopy h2 {
    text-align: left;
    margin: 0 0 24px;
  }
  .scopy ul {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--line-strong);
    font-size: 15px;
    line-height: 24px;
  }
  .scopy li {
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
  }
  .aside {
    margin: 16px 0 0;
    font: italic 15px/1.5 var(--font-display);
    color: var(--ink-2);
  }

  @media (max-width: 52rem) {
    .showcase {
      grid-template-columns: 1fr;
      gap: 32px;
    }
  }
</style>
