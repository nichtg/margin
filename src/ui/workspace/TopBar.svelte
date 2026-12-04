<script lang="ts">
  import type { DownloadPlan } from '../../workspace';
  import Icon from '../Icon.svelte';
  import { takeFiles } from '../files';

  interface Props {
    // The rule set the batch is built with; shown, not changed, here.
    ruleSetName: string;
    // False on the set-up card, where the bar shows only the brand.
    working: boolean;
    download: DownloadPlan;
    // Whether papers can be added right now.
    canAdd: boolean;
    onadd: (files: File[]) => void;
    ondownload: () => void;
  }

  let { ruleSetName, working, download, canAdd, onadd, ondownload }: Props = $props();

  let input = $state<HTMLInputElement>();
  const describedBy = $derived(download.disabledReason || download.skipLine ? 'download-why' : undefined);
</script>

<header class="bar">
  <a class="brand" href="/"><span class="mark" aria-hidden="true">M</span><span class="word">Margin</span></a>
  {#if working}
    <span class="chip" title="Rule set">
      <span class="sr-only">Rule set:</span>
      <span class="chip-name">{ruleSetName}</span>
    </span>
    <div class="actions">
      <button type="button" disabled={!canAdd} onclick={() => input?.click()}>
        <Icon name="file-plus" size={18} /><span>Add PDFs</span>
      </button>
      <input bind:this={input} type="file" accept="application/pdf,.pdf" multiple hidden onchange={(e) => onadd(takeFiles(e))} />
      <button
        type="button"
        class="btn small"
        aria-disabled={download.disabledReason ? 'true' : undefined}
        aria-describedby={describedBy}
        onclick={ondownload}
      >
        <Icon name="download" size={18} /><span>{download.label}</span>
      </button>
    </div>
  {/if}
</header>

<style>
  .bar {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    height: 56px;
    padding: 0 var(--space-2);
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    box-shadow: var(--e1);
    position: relative;
    z-index: 2;
    flex: none;
  }
  .brand {
    display: flex;
    gap: 10px;
    align-items: center;
    height: 40px;
    padding-right: var(--space-1);
    border-radius: var(--radius-xs);
    color: var(--ink);
    font: 600 19px/1 var(--font-display);
    text-decoration: none;
  }
  .mark {
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    background: var(--accent);
    color: var(--accent-ink);
    border-radius: var(--radius-sm);
    font-size: 15px;
    box-shadow: var(--e1);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    min-width: 0;
    height: 32px;
    padding: 0 12px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: var(--sunken);
    font-size: 14px;
    font-weight: 500;
  }
  .chip-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .actions {
    display: flex;
    gap: var(--space-1);
    margin-left: auto;
  }
  @media (max-width: 40rem) {
    .word {
      display: none;
    }
  }
</style>
