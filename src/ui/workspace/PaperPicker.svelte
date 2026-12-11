<script lang="ts">
  import type { WorksheetOptions } from '../../engine';
  import { ROW_STATUSES, STATUS_WORDS, type PaperStatus, type Row, type RowGroup } from '../../workspace';
  import Icon from '../Icon.svelte';
  import { settingsSummary } from '../workingSpaceChoices';
  import FileName from './FileName.svelte';

  interface Props {
    rows: readonly Row[];
    groups: readonly RowGroup[];
    counts: Record<PaperStatus, number>;
    open: number | null;
    options: WorksheetOptions;
    downloadNote: string | null;
    onopen: (paper: number) => void;
  }

  let { rows, groups, counts, open, options, downloadNote, onopen }: Props = $props();

  const row = $derived(open === null ? null : rows[open]);
  const shown = $derived((['ready', 'finding', 'needs-check', 'cant-open'] as const).filter((s) => s === 'ready' || counts[s] > 0));
  const canOpen = (r: Row) => r.status !== 'waiting' && r.status !== 'working';
  const uid = $props.id();
  let listOpen = $state(false);

  function pick(paper: number) {
    listOpen = false;
    onopen(paper);
  }
</script>

<section class="picker" aria-label="Batch">
  {#if rows.length > 1 && row && open !== null}
    <button type="button" class="pk" aria-expanded={listOpen} aria-controls="{uid}-papers" onclick={() => (listOpen = !listOpen)}>
      <span class="dot {ROW_STATUSES[row.status].dot}" aria-hidden="true"></span>
      <span class="text">
        <span class="name"><FileName name={row.name} /></span>
        <span class="counts">
          <span>Batch · {rows.length} PDFs</span>
          {#each shown as s (s)}
            <span class="c">· {STATUS_WORDS[s].count(counts[s])}</span>
          {/each}
        </span>
      </span>
      <span class="pos">{open + 1} of {rows.length}</span>
      <Icon name="chevron-down" size={18} />
    </button>
    {#if listOpen}
      <div class="papers" id="{uid}-papers">
        {#each groups as group (group.status)}
          {#if groups.length > 1}<h3 class="label">{group.heading}</h3>{/if}
          <ul>
            {#each group.rows as i (rows[i].id)}
              <li>
                <button type="button" class:on={open === i} aria-current={open === i} disabled={!canOpen(rows[i])} onclick={() => pick(i)}>
                  <span class="dot {ROW_STATUSES[rows[i].status].dot}" role="img" aria-label={ROW_STATUSES[rows[i].status].label}></span>
                  <span class="text">
                    <span class="name"><FileName name={rows[i].name} /></span>
                    <span class="note {rows[i].failure ? rows[i].status : ''}">{rows[i].note}</span>
                  </span>
                </button>
              </li>
            {/each}
          </ul>
        {/each}
      </div>
    {/if}
  {/if}
  {#if downloadNote}<p class="skip">{downloadNote}</p>{/if}
  <p class="sum"><Icon name="tune" size={16} /><span>Working space: {settingsSummary(options)}</span></p>
</section>

<style>
  .picker {
    display: none;
    padding: 12px var(--space-2) var(--space-2);
    background: var(--surface);
    border-bottom: 1px solid var(--line);
  }
  @media (max-width: 56.25rem) {
    .picker {
      display: block;
    }
  }
  .pk {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 60px;
    padding: var(--space-1) 12px var(--space-1) var(--space-2);
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-sm);
    background: var(--raised);
    box-shadow: none;
    box-sizing: border-box;
    text-align: left;
  }
  .pk[aria-expanded='true'] :global(.icon) {
    transform: rotate(180deg);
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
  .counts {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--space-half);
    font-size: 13px;
    line-height: 18px;
    font-weight: 400;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .c {
    white-space: nowrap;
  }
  .note {
    font-size: 13px;
    line-height: 18px;
    font-weight: 400;
    color: var(--muted);
  }
  .note.cant-open {
    color: var(--danger);
  }
  .note.needs-check {
    color: var(--warn-ink);
  }
  .pos {
    flex: none;
    font-size: 13px;
    font-weight: 400;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .pk :global(.icon) {
    flex: none;
    color: var(--muted);
    transition: transform var(--base);
  }
  .papers {
    display: flex;
    flex-direction: column;
    gap: var(--space-half);
    margin-top: var(--space-1);
  }
  .label {
    margin: var(--space-1) 0 0;
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  ul button {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 52px;
    padding: 6px 12px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    box-shadow: none;
    text-align: left;
  }
  ul button.on {
    background: var(--sunken);
    box-shadow: var(--inset);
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
