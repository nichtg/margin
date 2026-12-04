<script lang="ts">
  import type { WorksheetOptions } from '../../engine';
  import { STATUS_WORDS, type CountedStatus, type Row, type RowGroup } from '../../workspace';
  import Icon from '../Icon.svelte';
  import { settingsSummary } from '../workingSpaceChoices';
  import FileName from './FileName.svelte';
  import { dotClass, dotLabel } from './status';

  interface Props {
    rows: readonly Row[];
    groups: readonly RowGroup[];
    counts: Record<CountedStatus, number>;
    open: number | null;
    // The batch settings, summed up under the picker.
    options: WorksheetOptions;
    // Why Download is off, or what it skips.
    downloadNote: string | null;
    onopen: (paper: number) => void;
  }

  let { rows, groups, counts, open, options, downloadNote, onopen }: Props = $props();

  const row = $derived(open === null ? null : rows[open]);
  const shown = $derived((['ready', 'to-check', 'cant-open'] as const).filter((s) => s === 'ready' || counts[s] > 0));
  const canOpen = (r: Row) => r.status !== 'waiting' && r.status !== 'working';
</script>

<!-- Phones only: the batch list folds into one native select, so the chosen paper sits right under it. -->
<div class="picker">
  {#if rows.length > 1}
    <div class="head">
      <span class="label">Batch · {rows.length} PDFs</span>
      <p class="counts">
        {#each shown as s (s)}
          <span class="c"><span class="dot {s === 'to-check' ? 'warn' : s === 'cant-open' ? 'bad' : ''}" aria-hidden="true"></span>{counts[s]} {STATUS_WORDS[s].count}</span>
        {/each}
      </p>
    </div>
    {#if row && open !== null}
      <label class="pk">
        <span class="dot {dotClass(row.status)}" aria-hidden="true"></span>
        <span class="text">
          <span class="name"><FileName name={row.name} /></span>
          <span class="note {row.failure ? row.status : ''}">{row.note}</span>
        </span>
        <span class="pos">{open + 1} of {rows.length}</span>
        <Icon name="chevron-down" size={18} />
        <select aria-label="Paper" value={open} onchange={(e) => onopen(Number(e.currentTarget.value))}>
          {#each groups as group (group.status)}
            <optgroup label={group.heading}>
              {#each group.rows as i (rows[i].id)}
                <option value={i} disabled={!canOpen(rows[i])}>{rows[i].name} · {dotLabel(rows[i].status)}</option>
              {/each}
            </optgroup>
          {/each}
        </select>
      </label>
    {/if}
  {/if}
  {#if downloadNote}<p class="skip">{downloadNote}</p>{/if}
  <p class="sum"><Icon name="tune" size={16} /><span>Working space: {settingsSummary(options)}</span></p>
</div>

<style>
  .picker {
    display: none;
    padding: 12px var(--space-2) var(--space-2);
    background: var(--surface);
    border-bottom: 1px solid var(--line);
  }
  @media (max-width: 40rem) {
    .picker {
      display: block;
    }
  }
  /* The label and the counts share a row when they fit; otherwise the counts drop to their own line. */
  .head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 2px var(--space-1);
    margin-bottom: var(--space-1);
  }
  .counts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-half) 12px;
    margin: 0;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }
  .c {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  /* A native select over a styled row, so the system sheet does the picking. */
  .pk {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 60px;
    padding: var(--space-1) 12px var(--space-1) var(--space-2);
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-sm);
    background: var(--raised);
    box-shadow: var(--e1);
    box-sizing: border-box;
  }
  .pk:has(select:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .pk:active {
    background: var(--sunken);
  }
  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .name {
    font: 500 15px/20px var(--font-ui);
  }
  .note {
    font-size: 13px;
    line-height: 18px;
    color: var(--muted);
  }
  .note.cant-open {
    color: var(--danger);
  }
  .note.to-check {
    color: var(--warn-ink);
  }
  .pos {
    flex: none;
    font-size: 13px;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .pk :global(.icon) {
    flex: none;
    color: var(--muted);
  }
  .pk select {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    font-size: 16px;
    cursor: pointer;
  }
  .skip {
    margin: var(--space-1) 0 0;
    font-size: 13px;
    line-height: 18px;
    color: var(--muted);
  }
  .sum {
    display: flex;
    align-items: flex-start;
    gap: var(--space-1);
    margin: 10px 0 0;
    font-size: 13px;
    line-height: 18px;
    color: var(--muted);
  }
  .sum :global(.icon) {
    flex: none;
    margin-top: 1px;
  }
  .picker > :first-child {
    margin-top: 0;
  }
</style>
