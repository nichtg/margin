<script lang="ts">
  import { FAILURES, ROW_STATUSES, STATUS_WORDS, type PaperStatus, type Row } from '../../workspace';
  import { tick } from 'svelte';
  import Icon, { type IconName } from '../Icon.svelte';
  import { takeFiles } from '../files';

  interface Props {
    rows: readonly Row[];
    counts: Record<PaperStatus, number>;
    canAdd: boolean;
    message: string | null;
    onadd: (files: File[]) => void;
    onopen: (paper: number) => void;
    onremove: (paper: number) => void;
    ondismiss: () => void;
  }

  let { rows, counts, canAdd, message, onadd, onopen, onremove, ondismiss }: Props = $props();

  const ACTIONS: Partial<Record<PaperStatus, { label: string; icon: IconName }>> = {
    ready: { label: 'Open', icon: 'open-in' },
    'needs-check': { label: 'Check', icon: 'search' },
  };

  const shown = $derived((['ready', 'finding', 'needs-check', 'cant-open'] as const).filter((s) => counts[s] > 0));
  const papers = $derived(`${rows.length} ${rows.length === 1 ? 'paper' : 'papers'}`);
  const finished = (row: Row) => row.status !== 'waiting' && row.status !== 'working';
  const detail = (row: Row) => (row.note === ROW_STATUSES[row.status].label ? null : row.note);

  let input = $state<HTMLInputElement>();
  let heading = $state<HTMLElement>();
  let list = $state<HTMLElement>();

  async function remove(paper: number) {
    onremove(paper);
    await tick();
    const next = list?.querySelectorAll<HTMLElement>('.name')[paper];
    (next ?? heading)?.focus();
  }

  function dragging(event: DragEvent) {
    event.preventDefault();
  }

  function dropped(event: DragEvent) {
    event.preventDefault();
    onadd([...(event.dataTransfer?.files ?? [])]);
  }
</script>

<svelte:window ondragover={dragging} ondrop={dropped} />

<section class="batch" aria-labelledby="batch-heading">
  <div class="head">
    <h2 id="batch-heading" tabindex="-1" bind:this={heading}>
      <span class="n">{papers}</span>
      <span class="counts"><span class="cl">{#each shown as s (s)}<span class="count">{STATUS_WORDS[s].count(counts[s])}</span>{/each}</span></span>
    </h2>
    <button type="button" class="add" disabled={!canAdd} onclick={() => input?.click()}>
      <Icon name="file-plus" size={18} /><span>Add PDFs</span>
    </button>
    <input bind:this={input} type="file" accept="application/pdf,.pdf" multiple hidden onchange={(e) => onadd(takeFiles(e))} />
  </div>
  {#if message}
    <div class="message" role="status">
      <p>{message}</p>
      <button type="button" class="dismiss" onclick={ondismiss}>Dismiss</button>
    </div>
  {/if}
  <ul class="rows" bind:this={list}>
    {#each rows as row, i (row.id)}
      {@const shownAs = ROW_STATUSES[row.status]}
      {@const action = ACTIONS[shownAs.status]}
      {@const more = detail(row)}
      <li class="row">
        <span class="dot {shownAs.dot}" aria-hidden="true"></span>
        <span class="txt">
          <span class="name" tabindex="-1" title={row.name}>{row.name}</span>
          <span class="status"><span class="word {shownAs.status}">{shownAs.label}</span>{more ? ` · ${more}` : ''}</span>
          {#if row.failure}<span class="fix">{FAILURES[row.failure].fix}</span>{/if}
        </span>
        <span class="act">
          {#if action}
            <button type="button" class="go" aria-label="{action.label} {row.name}" onclick={() => onopen(i)}>
              <Icon name={action.icon} size={16} /><span>{action.label}</span>
            </button>
          {/if}
          {#if finished(row)}
            <button type="button" class="rm" aria-label="Remove {row.name}" onclick={() => remove(i)}><Icon name="x" size={18} /></button>
          {/if}
        </span>
      </li>
    {/each}
  </ul>
  <p class="hint">Drop more PDFs anywhere on this page.</p>
</section>

<style>
  .batch {
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-xs);
    background: var(--paper);
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 60px;
    padding: var(--space-1) 12px var(--space-1) var(--space-2);
    border-bottom: 1px solid var(--line);
  }
  h2 {
    min-width: 0;
    margin: 0;
    font: 600 21px/1.2 var(--font-display);
    font-variant: normal;
    letter-spacing: -0.01em;
  }
  .n {
    display: block;
  }
  .counts {
    display: block;
    margin-top: 2px;
    overflow: hidden;
    font: 14px/1.4 var(--font-ui);
    color: var(--muted);
    letter-spacing: 0;
  }
  .cl {
    display: flex;
    flex-wrap: wrap;
    margin-left: -14px;
  }
  .count {
    position: relative;
    padding-left: 14px;
    white-space: nowrap;
  }
  .count::before {
    content: '·';
    position: absolute;
    left: 4px;
  }
  .add {
    flex: none;
    min-height: 44px;
  }
  .message {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: var(--space-1) 12px var(--space-1) var(--space-2);
    border-bottom: 1px solid var(--line);
    font-size: 14px;
  }
  .message p {
    flex: 1;
    margin: 0;
  }
  .dismiss {
    min-height: 44px;
  }
  .rows {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .row {
    display: grid;
    grid-template-columns: 32px minmax(0, 1fr) auto;
    align-items: center;
    min-height: 64px;
    padding: 10px 12px 10px 0;
    border-bottom: 1px solid var(--line);
    box-sizing: border-box;
  }
  .row .dot {
    justify-self: center;
  }
  .txt {
    min-width: 0;
    padding: 0 12px 0 var(--space-half);
  }
  .name,
  .status {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .name {
    font: 600 15px/24px var(--font-ui);
  }
  .status {
    font: 14px/24px var(--font-ui);
    color: var(--muted);
  }
  .word {
    font-weight: 600;
    color: var(--ink-2);
  }
  .word.ready {
    color: var(--ok);
  }
  .word.needs-check {
    color: var(--warn-ink);
  }
  .word.cant-open {
    color: var(--danger);
  }
  .fix {
    display: block;
    font: 14px/24px var(--font-ui);
  }
  .act {
    display: grid;
    grid-template-columns: 104px 44px;
    align-items: center;
    gap: var(--space-half);
  }
  .go {
    grid-column: 1;
    width: 100%;
    min-height: 44px;
    padding: 0 12px;
  }
  .rm {
    grid-column: 2;
    width: 44px;
    min-height: 44px;
    padding: 0;
    border-color: transparent;
    background: transparent;
    box-shadow: none;
    color: var(--muted);
  }
  .hint {
    margin: 0;
    padding: 12px 12px 10px var(--space-2);
    font-size: 14px;
    color: var(--muted);
  }
  @media (hover: none) and (pointer: coarse) {
    .hint {
      display: none;
    }
  }
  @media (max-width: 37.5rem) {
    .head {
      padding-right: 0;
    }
    .row {
      padding-right: 0;
    }
    .txt {
      padding: 0 var(--space-1) 0 0;
    }
    .act {
      grid-template-columns: 86px 44px;
      gap: 2px;
    }
    .go {
      padding: 0 var(--space-1);
      gap: 5px;
    }
  }
</style>
