<script lang="ts">
  import type { Progress, Row } from '../../workspace';
  import Icon from '../Icon.svelte';
  import { dotClass } from './status';

  interface Props {
    rows: readonly Row[];
    progress: Progress;
    // Why Download is off while the batch works.
    downloadReason: string | null;
    onopen: (paper: number) => void;
    oncancel: () => void;
  }

  let { rows, progress, downloadReason, onopen, oncancel }: Props = $props();

  const finished = (row: Row) => row.status !== 'waiting' && row.status !== 'working';
</script>

<main class="empty">
  <div class="progress" role="status">
    <p class="ptitle"><span class="dot busy" aria-hidden="true"></span>Working… {progress.done} of {progress.total}</p>
    <div
      class="track"
      role="progressbar"
      aria-label="Papers done"
      aria-valuemin={0}
      aria-valuemax={progress.total}
      aria-valuenow={progress.done}
    >
      <div class="fill" style:transform="scaleX({progress.total ? progress.done / progress.total : 0})"></div>
    </div>
    <ul>
      {#each rows as row, i (row.id)}
        <li>
          <span class="dot {dotClass(row.status)}" aria-hidden="true"></span>
          <span class="pname">{row.name}</span>
          {#if finished(row)}
            <!-- A finished paper opens straight away; the others keep working. -->
            <button type="button" class="open" onclick={() => onopen(i)} aria-label="Open {row.name}">
              <span class="note">{row.note}</span>
              <span class="open-word">Open<Icon name="chevron-right" size={14} /></span>
            </button>
          {:else}
            <span class="note">{row.note}</span>
          {/if}
        </li>
      {/each}
    </ul>
    <div class="pfoot">
      <p class="pwhy" id="download-why">{downloadReason} Open a finished one to look now.</p>
      <button type="button" onclick={oncancel}>Cancel</button>
    </div>
  </div>
</main>

<style>
  .empty {
    flex: 1;
    min-height: 0;
    overflow: auto;
    display: grid;
    place-items: start center;
    padding: var(--space-6) var(--space-3);
  }
  .progress {
    width: min(32rem, 100%);
    padding: var(--space-3);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--e3);
    box-sizing: border-box;
  }
  .ptitle {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    margin: 0 0 var(--space-2);
    font: 500 18px/1.3 var(--font-display);
    font-variant-numeric: tabular-nums;
  }
  .track {
    height: 6px;
    background: var(--sunken);
    border-radius: 999px;
    overflow: hidden;
    margin-bottom: var(--space-2);
  }
  /* Scales from the left, so the fill always equals done / total. */
  .fill {
    height: 100%;
    background: var(--accent);
    border-radius: inherit;
    transform-origin: left;
    transition: transform var(--base) var(--ease-out);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    font-size: 14px;
    line-height: 24px;
  }
  li {
    display: grid;
    grid-template-columns: 8px minmax(0, 1fr) auto;
    gap: 12px;
    align-items: center;
  }
  .pname {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .note {
    color: var(--muted);
  }
  .open {
    min-height: 28px;
    padding: 0 var(--space-1);
    gap: var(--space-1);
    border-color: transparent;
    background: transparent;
    box-shadow: none;
    font-weight: 400;
  }
  .open-word {
    display: inline-flex;
    align-items: center;
    font-weight: 500;
    color: var(--ink);
  }
  .pfoot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    margin-top: var(--space-3);
    padding-top: var(--space-2);
    border-top: 1px solid var(--line);
  }
  .pwhy {
    margin: 0;
    color: var(--muted);
    font-size: 13px;
  }
</style>
