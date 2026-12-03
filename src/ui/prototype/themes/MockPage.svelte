<script lang="ts">
  // PROTOTYPE, throwaway: a fake paper page. "worksheet" adds Working Space under each Question.
  interface Props {
    mode: 'source' | 'worksheet';
    first?: number;
    selected?: number | null;
    onselect?: (q: number) => void;
  }
  let { mode, first = 1, selected = null, onselect }: Props = $props();

  const questions = [
    { lines: [92, 80, 64], parts: ['(a)', '(b)'] },
    { lines: [88, 70], parts: [] },
    { lines: [95, 82, 90, 40], parts: ['(a)', '(b)', '(c)'] },
  ];
</script>

<div class="page" class:worksheet={mode === 'worksheet'}>
  {#each questions as q, i (i)}
    {@const n = first + i}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="q" class:sel={selected === n} class:clickable={!!onselect} onclick={() => onselect?.(n)}>
      <div class="qlabel">Question {n}</div>
      {#each q.lines as w, j (j)}
        <div class="txt" style:width="{w}%"></div>
      {/each}
      {#if mode === 'source' || q.parts.length === 0}
        {#each q.parts as p (p)}
          <div class="part"><span>{p}</span><div class="txt" style:width="60%"></div></div>
        {/each}
        {#if mode === 'worksheet'}<div class="ws" style:height="72px"></div>{/if}
      {:else}
        {#each q.parts as p (p)}
          <div class="part"><span>{p}</span><div class="txt" style:width="60%"></div></div>
          <div class="ws" style:height="44px"></div>
        {/each}
      {/if}
    </div>
  {/each}
</div>

<style>
  .page {
    aspect-ratio: 1 / 1.414;
    background: #fff;
    color: #222;
    padding: 9% 9%;
    box-sizing: border-box;
    box-shadow: var(--shadow), 0 0 0 1px var(--line);
    overflow: hidden;
    font-family: Georgia, serif;
    font-size: 10px;
  }
  .q {
    padding: 4px 6px;
    margin: 0 -6px 10px;
    border-radius: var(--radius-sm);
    border: 1px solid transparent;
  }
  .q.clickable {
    cursor: pointer;
  }
  .q.clickable:hover {
    border-color: var(--line-strong);
  }
  .q.sel {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .qlabel {
    font-weight: 700;
    margin-bottom: 4px;
  }
  .txt {
    height: 5px;
    background: #cfcfcf;
    border-radius: 2px;
    margin: 4px 0;
  }
  .part {
    display: flex;
    gap: 6px;
    align-items: center;
    margin: 3px 0 3px 10px;
  }
  .part .txt {
    flex: 0 0 auto;
  }
  .ws {
    margin: 4px 0 8px;
    background: var(--ws-pattern);
    border: 1px dashed var(--line-strong);
    border-radius: var(--radius-sm);
    opacity: 0.8;
  }
</style>
