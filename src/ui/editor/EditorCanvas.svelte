<script lang="ts">
  import type { BatchSource } from '../../batch';
  import type { Plan, QuestionId } from '../../engine/types';
  import SourcePages from '../workspace/SourcePages.svelte';
  import { editorOverlays } from './editor';

  interface Props {
    // The Source PDF; read again here only to draw its pages.
    source: BatchSource;
    plan: Plan;
    selected: QuestionId | null;
    onselect: (id: QuestionId) => void;
    zoom: number;
    onpages?: (count: number) => void;
  }

  let { source, plan, selected, onselect, zoom, onpages }: Props = $props();

  const pct = (fraction: number) => `${fraction * 100}%`;
</script>

{#snippet regions(page: number, heights: number[])}
  {#each editorOverlays(plan, heights)[page - 1] ?? [] as box, b (b)}
    {#if box.kind === 'question'}
      <!-- A question's later pages are reached through its first, so only the first is in the tab order. -->
      <button
        type="button"
        class="q"
        class:sel={box.id === selected}
        class:discarded={box.discarded}
        style:top={pct(box.top)}
        style:height={pct(box.bottom - box.top)}
        aria-label={box.label}
        aria-pressed={box.id === selected}
        tabindex={box.first ? 0 : -1}
        onclick={() => onselect(box.id)}
      >
        <span class="tag" aria-hidden="true">{box.label}</span>
      </button>
    {:else if box.kind === 'sub-part'}
      <div class="part" class:merged={box.merged} style:top={pct(box.top)} style:height={pct(box.bottom - box.top)} aria-hidden="true">
        <span class="tag">{box.label}</span>
      </div>
    {:else}
      <div class="skipped" style:top={pct(box.top)} title={box.label} aria-hidden="true"></div>
    {/if}
  {/each}
{/snippet}

{#key source}
  <SourcePages {source} {zoom} overlay={regions} {onpages} />
{/key}

<style>
  .q {
    position: absolute;
    left: 0;
    right: 0;
    display: block;
    min-height: 0;
    height: auto;
    margin: 0;
    padding: 0;
    border: 1.5px solid var(--control);
    border-radius: var(--radius-xs);
    background: var(--overlay-question);
    box-shadow: none;
    cursor: pointer;
    transition:
      border-color var(--fast),
      background-color var(--base) var(--ease-out);
  }
  @media (hover: hover) {
    .q:hover {
      border-color: var(--ink-2);
      background: var(--overlay-question);
      box-shadow: none;
      transform: none;
    }
    .q.sel:hover {
      background: color-mix(in srgb, var(--highlight) 35%, transparent);
    }
  }
  /* Yellow marks only the selected question. */
  .q.sel {
    border: 2px solid var(--accent);
    background: color-mix(in srgb, var(--highlight) 35%, transparent);
    z-index: 1;
  }
  .q.discarded {
    border-style: dotted;
    background: var(--overlay-muted);
  }
  .q:focus-visible {
    outline-offset: 1px;
    z-index: 2;
  }
  .tag {
    position: absolute;
    top: 0;
    left: 0;
    padding: 0 var(--space-half);
    font: 500 11px/16px var(--font-ui);
    color: var(--accent-ink);
    background: var(--accent);
    border-bottom-right-radius: var(--radius-xs);
    white-space: nowrap;
  }
  .q.discarded .tag {
    background: var(--ink-2);
  }
  .part {
    position: absolute;
    left: 12px;
    right: 0;
    border-top: 1px solid var(--ok);
    pointer-events: none;
  }
  /* A merged Sub-part shares the Working Space before it, so its line is dashed. */
  .part.merged {
    border-top-style: dashed;
  }
  .part .tag {
    left: auto;
    right: 0;
    background: var(--ok);
  }
  .skipped {
    position: absolute;
    left: 0;
    right: 0;
    border-top: 3px dotted var(--warn);
    pointer-events: none;
  }
</style>
