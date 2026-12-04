<script lang="ts">
  import { FAILURES, STATUS_WORDS, type CountedStatus, type Progress, type Row, type RowGroup } from '../../workspace';
  import Icon from '../Icon.svelte';
  import FileName from './FileName.svelte';
  import { dotClass, dotLabel } from './status';

  interface Props {
    rows: readonly Row[];
    groups: readonly RowGroup[];
    counts: Record<CountedStatus, number>;
    // Set while the rest of the batch still works.
    progress: Progress | null;
    open: number | null;
    // Why Download is off, or what it skips.
    downloadNote: string | null;
    onopen: (paper: number) => void;
    oncancel: () => void;
  }

  let { rows, groups, counts, progress, open, downloadNote, onopen, oncancel }: Props = $props();

  const shown = $derived((['ready', 'to-check', 'cant-open'] as const).filter((s) => s === 'ready' || counts[s] > 0));
  const canOpen = (row: Row) => row.status !== 'waiting' && row.status !== 'working';
</script>

<aside class="files" aria-label="Batch">
  <div class="head">
    <div class="band">
      <h2 class="band-title">Batch</h2>
      <span class="band-n">{rows.length} PDFs</span>
    </div>
    <p class="counts" role="status">
      {#if progress}
        <span class="c"><span class="dot busy" aria-hidden="true"></span>Working… {progress.done} of {progress.total}</span>
        <button type="button" class="cancel" onclick={oncancel}>Cancel</button>
      {:else}
        {#each shown as s (s)}
          <span class="c"><span class="dot {s === 'to-check' ? 'warn' : s === 'cant-open' ? 'bad' : ''}" aria-hidden="true"></span>{counts[s]} {STATUS_WORDS[s].count}</span>
        {/each}
      {/if}
    </p>
    {#if downloadNote}
      <p class="skip" id="download-why">{downloadNote}</p>
    {/if}
  </div>
  {#each groups as group (group.status)}
    <!-- Headings only when the batch has more than one kind of paper. -->
    {#if groups.length > 1}<h3 class="label group-label">{group.heading}</h3>{/if}
    <ul>
      {#each group.rows as i (rows[i].id)}
        {@const row = rows[i]}
        <li>
          <button type="button" class:on={open === i} aria-current={open === i} disabled={!canOpen(row)} onclick={() => onopen(i)}>
            <span class="dot {dotClass(row.status)}" role="img" aria-label={dotLabel(row.status)}></span>
            <span class="fname"><FileName name={row.name} /></span>
            {#if row.failure}
              <span class="note reason {row.status}">{row.note}</span>
              <span class="fix">{FAILURES[row.failure].fix}<Icon name="chevron-right" size={14} /></span>
            {:else}
              <span class="note">{row.note}</span>
            {/if}
          </button>
        </li>
      {/each}
    </ul>
  {/each}
</aside>

<style>
  .files {
    background: var(--surface);
    border-right: 1px solid var(--line);
    overflow: auto;
  }
  .head {
    position: sticky;
    top: 0;
    background: var(--surface);
    padding-bottom: var(--space-1);
    z-index: 1;
  }
  .band {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    height: 52px;
    padding: 0 var(--space-2) 0 var(--space-3);
    border-bottom: 1px solid var(--line);
  }
  .band-title {
    margin: 0;
    font: 500 18px/1 var(--font-display);
  }
  .band-n {
    color: var(--muted);
    font-size: 13px;
  }
  .counts {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-half) var(--space-2);
    margin: 0;
    padding: 12px var(--space-2) 0 var(--space-3);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }
  .c {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }
  .cancel {
    min-height: 28px;
    padding: 0 10px;
    font-size: 13px;
  }
  .skip {
    margin: var(--space-1) var(--space-2) 0 var(--space-3);
    color: var(--muted);
    font-size: 12px;
    line-height: 16px;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0 var(--space-1) var(--space-2);
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  li button {
    width: 100%;
    display: grid;
    grid-template-columns: 8px minmax(0, 1fr);
    justify-content: stretch;
    column-gap: 12px;
    row-gap: 2px;
    text-align: left;
    white-space: normal;
    min-height: 0;
    padding: var(--space-1) 12px var(--space-1) var(--space-2);
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    box-shadow: none;
    font: 14px/20px var(--font-ui);
  }
  li button:disabled {
    background: transparent;
    color: var(--muted);
    cursor: default;
  }
  li button:focus-visible {
    outline-offset: -2px;
  }
  @media (hover: hover) {
    li button:hover:not(:disabled) {
      background: var(--sunken);
      box-shadow: none;
      transform: none;
    }
  }
  /* The open paper: a raised row with a graphite bar. */
  li button.on {
    background: var(--raised);
    box-shadow:
      var(--e1),
      0 0 0 1px var(--line);
  }
  li button.on::before {
    content: '';
    position: absolute;
    left: 4px;
    top: 10px;
    bottom: 10px;
    width: 3px;
    border-radius: 2px;
    background: var(--accent);
  }
  .group-label {
    margin: 0;
    padding: 12px var(--space-2) 6px var(--space-3);
  }
  .fname {
    font-weight: 500;
    min-width: 0;
  }
  .note {
    grid-column: 2;
    font-size: 12px;
    line-height: 16px;
    color: var(--muted);
  }
  .reason.cant-open {
    color: var(--danger);
  }
  .reason.to-check {
    color: var(--warn-ink);
  }
  /* The next step, named the same as the main button on the paper's card. */
  .fix {
    grid-column: 2;
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    font-size: 13px;
    line-height: 18px;
    font-weight: 500;
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
  }
  @media (hover: hover) {
    li button:hover .fix {
      text-decoration-color: currentColor;
    }
  }
  .dot {
    align-self: center;
  }
</style>
