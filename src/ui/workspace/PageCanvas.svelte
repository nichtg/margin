<script lang="ts">
  import type { ReviewOverrides } from '../../engine';
  import type { FailureAction, Row, View } from '../../workspace';
  import Icon from '../Icon.svelte';
  import ReviewPanel from '../review/ReviewPanel.svelte';
  import FailureCard from './FailureCard.svelte';
  import PdfPages from './PdfPages.svelte';
  import SourcePages from './SourcePages.svelte';

  interface Props {
    row: Row;
    view: View;
    // The rule set the batch was built with, and how many of its papers are ready: for the failure card.
    ruleSetName: string;
    readyCount: number;
    onview: (view: View) => void;
    onedits: (edits: ReviewOverrides) => void;
    ondownload: () => void;
    // The failure card's next steps; one left out is not offered.
    onfailure: Partial<Record<FailureAction, () => void>>;
  }

  let { row, view, ruleSetName, readyCount, onview, onedits, ondownload, onfailure }: Props = $props();

  const plan = $derived(row.item?.plan ?? null);
  const worksheet = $derived(row.item?.worksheetPdf ?? null);
  const canEdit = $derived(plan?.status === 'ok');
  // A paper to check has readable pages, where its questions get marked by hand.
  const toCheck = $derived(row.status === 'to-check');
  const failed = $derived(row.status === 'to-check' || row.status === 'cant-open');
  const pageCount = $derived(plan?.pageCount ?? 0);
</script>

<section class="editor" aria-label="Editor">
  <div class="tools" role="toolbar" aria-label="Editor tools">
    <div class="seg" role="group" aria-label="Show">
      <button type="button" class:on={view === 'worksheet'} aria-pressed={view === 'worksheet'} disabled={!worksheet} onclick={() => onview('worksheet')}>
        Worksheet
      </button>
      <button type="button" class:on={view === 'source'} aria-pressed={view === 'source'} disabled={!canEdit && !toCheck} onclick={() => onview('source')}>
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
    {#if view === 'source' && toCheck}
      {#key row.source}
        <SourcePages source={row.source} />
      {/key}
    {:else if failed}
      <FailureCard {row} {ruleSetName} {readyCount} on={onfailure} />
    {:else if view === 'source' && plan && canEdit}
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
      <p class="waiting">{row.note}</p>
    {/if}
  </div>

  <div class="status" role="status">
    {#if row.rebuilding}
      <span>Rebuilding the worksheet…</span>
    {:else if worksheet}
      <span>{row.note}{pageCount ? ` · ${pageCount} source ${pageCount === 1 ? 'page' : 'pages'}` : ''}</span>
    {:else}
      <span>{row.note}</span>
    {/if}
    {#if row.status !== 'cant-open'}<span class="phone-only">Open Margin on a tablet or computer to use the editor.</span>{/if}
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
  .waiting {
    margin: 0;
    text-align: center;
    color: var(--muted);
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
  .phone-only {
    display: none;
  }
  /* Phones get a read-only preview that flows at full height: the page scrolls, not a box inside it. */
  @media (max-width: 40rem) {
    .editor {
      flex: none;
    }
    .seg {
      display: none;
    }
    .tools {
      height: 60px;
    }
    .seg button,
    .dl {
      min-height: 44px;
    }
    .canvas {
      overflow: visible;
      padding: var(--space-2);
    }
    .status {
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-half);
      height: auto;
      padding: 12px var(--space-2);
      white-space: normal;
    }
    .phone-only {
      display: block;
      color: var(--ink);
    }
  }
</style>
