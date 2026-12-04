<script lang="ts">
  import type { ReviewOverrides } from '../../engine';
  import type { Row, View } from '../../workspace';
  import Icon from '../Icon.svelte';
  import ReviewPanel from '../review/ReviewPanel.svelte';
  import PdfPages from './PdfPages.svelte';

  interface Props {
    row: Row;
    view: View;
    onview: (view: View) => void;
    onedits: (edits: ReviewOverrides) => void;
    ondownload: () => void;
    // Opens the rule set menu, to re-run the batch with a better match.
    ontryanother?: () => void;
  }

  let { row, view, onview, onedits, ondownload, ontryanother }: Props = $props();

  const plan = $derived(row.item?.plan ?? null);
  const worksheet = $derived(row.item?.worksheetPdf ?? null);
  const canEdit = $derived(plan?.status === 'ok');
  const pageCount = $derived(plan?.pageCount ?? 0);
</script>

<section class="editor" aria-label="Editor">
  <div class="tools" role="toolbar" aria-label="Editor tools">
    <div class="seg" role="group" aria-label="Show">
      <button type="button" class:on={view === 'worksheet'} aria-pressed={view === 'worksheet'} disabled={!worksheet} onclick={() => onview('worksheet')}>
        Worksheet
      </button>
      <button type="button" class:on={view === 'source'} aria-pressed={view === 'source'} disabled={!canEdit} onclick={() => onview('source')}>
        Source PDF
      </button>
    </div>
    <div class="grow"></div>
    <button type="button" class="dl" disabled={!worksheet || row.rebuilding} onclick={ondownload}>
      <Icon name="download" size={18} /><span>This worksheet</span>
    </button>
  </div>

  <!-- Focusable, so the pages can be scrolled from the keyboard. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="canvas" tabindex="0" role="region" aria-label="Pages">
    {#if view === 'source' && plan && canEdit}
      <ReviewPanel
        source={row.source}
        {plan}
        overrides={row.edits}
        rebuilding={row.rebuilding}
        onchange={onedits}
        onclose={() => onview('worksheet')}
      />
    {:else if worksheet}
      {#key worksheet}
        <div class:dim={row.rebuilding}>
          <PdfPages pdf={worksheet} name={row.name} />
        </div>
      {/key}
    {:else}
      <div class="no-worksheet">
        <p class="title">{row.note}</p>
        <p>Margin couldn’t make a worksheet from {row.name}.</p>
        {#if row.status === 'to-check' && ontryanother}
          <button type="button" onclick={ontryanother}>Try another rule set</button>
        {/if}
      </div>
    {/if}
  </div>

  <div class="status" role="status">
    {#if row.rebuilding}
      <span>Rebuilding the worksheet…</span>
    {:else if worksheet}
      <span>{row.note}{pageCount ? ` · ${pageCount} source ${pageCount === 1 ? 'page' : 'pages'}` : ''}</span>
    {:else}
      <span>No worksheet</span>
    {/if}
  </div>
</section>

<style>
  .editor {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: var(--sunken);
  }
  .tools {
    display: flex;
    align-items: center;
    gap: var(--space-half);
    height: 52px;
    padding: 0 12px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    flex: none;
    min-width: 0;
    overflow: hidden;
  }
  .seg {
    display: flex;
    padding: 3px;
    background: var(--sunken);
    border-radius: var(--radius-sm);
  }
  .seg button {
    min-height: 30px;
    border: 0;
    padding: 0 12px;
    background: transparent;
    box-shadow: none;
    color: var(--muted);
    font-size: 13px;
    border-radius: var(--radius-xs);
  }
  .seg button.on {
    background: var(--accent);
    color: var(--accent-ink);
    box-shadow: var(--e1);
  }
  /* Inset, so the ring stays inside its own segment. */
  .seg button:focus-visible {
    outline-offset: -2px;
  }
  .seg button:disabled {
    background: transparent;
  }
  @media (hover: hover) {
    .seg button:hover:not(:disabled, .on) {
      color: var(--ink);
      background: var(--line);
      box-shadow: none;
      transform: none;
    }
    .seg button.on:hover {
      background: var(--accent);
      color: var(--accent-ink);
    }
  }
  .grow {
    flex: 1;
  }
  .dl {
    min-height: 36px;
  }
  .canvas {
    flex: 1;
    overflow: auto;
    padding: var(--space-4);
  }
  /* Greyed rather than faded, so nothing drops below text contrast while it rebuilds. */
  .dim {
    filter: grayscale(1) brightness(0.92);
    transition: filter var(--base);
  }
  .no-worksheet {
    width: min(32rem, 100%);
    margin: 0 auto;
    padding: var(--space-3);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--e2);
  }
  .no-worksheet p {
    margin: 0;
    color: var(--muted);
  }
  .no-worksheet .title {
    margin-bottom: var(--space-1);
    color: var(--ink);
    font: 500 18px/1.3 var(--font-display);
  }
  .status {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    height: 32px;
    padding: 0 var(--space-2);
    white-space: nowrap;
    overflow: hidden;
    font-size: 12px;
    color: var(--muted);
    border-top: 1px solid var(--line);
    background: var(--surface);
    flex: none;
  }
  @media (max-width: 75rem) {
    .canvas {
      padding: var(--space-3);
    }
  }
</style>
