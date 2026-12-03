<script lang="ts">
  // PROTOTYPE, throwaway: a fake paper page. Working Space grows in when mode switches to "worksheet".
  // "labels" off hides question labels, "scan" looks photographed, "trim" ends the page on a whole box (landing hero).
  interface Props {
    mode: 'source' | 'worksheet';
    first?: number;
    selected?: number | null;
    onselect?: (q: number) => void;
    labels?: boolean;
    scan?: boolean;
    trim?: boolean;
  }
  let { mode, first = 1, selected = null, onselect, labels = true, scan = false, trim = false }: Props = $props();

  const all = [
    { lines: [92, 80, 64], parts: ['(a)', '(b)'] },
    { lines: [88, 70], parts: [] },
    { lines: [95, 82, 90, 40], parts: ['(a)', '(b)', '(c)'] },
  ];
  const questions = $derived(trim ? all.map((q, i) => (i === 2 ? { lines: q.lines.slice(0, 2), parts: q.parts.slice(0, 1) } : q)) : all);
</script>

<div class="page" class:worksheet={mode === 'worksheet'} class:scan>
  {#each questions as q, i (i)}
    {@const n = first + i}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="q" class:sel={selected === n} class:clickable={!!onselect} onclick={() => onselect?.(n)}>
      {#if labels}<div class="qlabel">Question {n}</div>{:else}<div class="txt lead" style:width="34%"></div>{/if}
      {#each q.lines as w, j (j)}
        <div class="txt" style:width="{w}%"></div>
      {/each}
      {#if q.parts.length === 0}
        <div class="ws" style:--h="64px" style:--d={i}></div>
      {:else}
        {#each q.parts as p, k (p)}
          <div class="part"><span>{p}</span><div class="txt" style:width="60%"></div></div>
          <div class="ws" style:--h="36px" style:--d={i + k * 0.4}></div>
        {/each}
      {/if}
    </div>
  {/each}
</div>

<style>
  .page {
    aspect-ratio: 1 / 1.414;
    background: var(--paper);
    color: #2a2620;
    padding: 9%;
    box-sizing: border-box;
    border-radius: 4px;
    box-shadow: var(--e2), 0 0 0 1px rgb(60 45 20 / 0.06);
    overflow: hidden;
    font-family: Georgia, serif;
    font-size: 10px;
  }
  /* A photographed page: grey, slightly skewed, soft-edged lines. */
  .page.scan {
    background: linear-gradient(170deg, #efe8da, #ddd3bf);
  }
  .scan .q {
    transform: rotate(-0.8deg);
    filter: blur(0.4px);
  }
  .scan .txt {
    background: #b3a993;
  }
  .scan .qlabel {
    color: #5a5245;
  }
  .q {
    padding: 4px 6px;
    margin: 0 -6px 8px;
    border-radius: 6px;
    outline: 1.5px solid transparent;
    transition:
      outline-color var(--fast),
      background-color var(--base) var(--ease-out);
  }
  .q.clickable {
    cursor: pointer;
  }
  .q.clickable:hover {
    outline-color: var(--line-strong);
  }
  .q.sel,
  .q.sel:hover {
    outline-color: var(--accent);
    background: color-mix(in srgb, var(--highlight) 35%, transparent);
  }
  .qlabel {
    font-weight: 700;
    margin-bottom: 4px;
  }
  /* With no labels, each block opens with a short heavier line, like a sentence that isn't a label. */
  .txt.lead {
    height: 6px;
    margin: 2px 0 6px;
  }
  .txt {
    height: 5px;
    background: #d6d0c4;
    border-radius: 3px;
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
    height: 0;
    margin: 0;
    opacity: 0;
    background: var(--ws-pattern);
    border: 1px dashed color-mix(in srgb, var(--accent) 45%, transparent);
    border-radius: 5px;
    transition:
      height var(--slow) var(--ease-out),
      margin var(--slow) var(--ease-out),
      opacity var(--base);
    transition-delay: calc(var(--d) * 160ms);
  }
  .worksheet .ws {
    height: var(--h);
    margin: 4px 0 8px;
    opacity: 1;
  }
</style>
