<script lang="ts">
  import EditorDemo from './EditorDemo.svelte';
  import { reveal } from './reveal';

  const editorPoints = ['Drag where a question starts or ends', 'Merge or split sub-parts', 'Discard anything that isn’t a question'];
</script>

<section id="editor" class="showcase" aria-labelledby="editor-title">
  <div class="scopy" use:reveal>
    <p class="label">The editor</p>
    <h2 id="editor-title">Margin got a question wrong? Fix the split.</h2>
    <ul>
      {#each editorPoints as p (p)}
        <li><span class="tick" aria-hidden="true"></span>{p}</li>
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
    margin: 12px 0 24px;
  }
  .scopy ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
    font-size: 16px;
    line-height: 24px;
  }
  .scopy li {
    display: flex;
    gap: 12px;
    align-items: center;
  }
  .tick {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 2px;
    background: var(--accent);
  }
  .aside {
    margin: 24px 0 0;
    color: var(--muted);
    font-size: 14px;
  }

  @media (max-width: 52rem) {
    .showcase {
      grid-template-columns: 1fr;
      gap: 32px;
    }
  }
</style>
