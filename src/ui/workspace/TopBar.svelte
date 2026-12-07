<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { DownloadPlan } from '../../workspace';
  import Icon from '../Icon.svelte';
  import { takeFiles } from '../files';

  interface Props {
    chip?: Snippet;
    settings?: Snippet;
    batchStarted: boolean;
    download: DownloadPlan;
    canAdd: boolean;
    onadd: (files: File[]) => void;
    ondownload: () => void;
  }

  let { chip, settings, batchStarted, download, canAdd, onadd, ondownload }: Props = $props();

  let input = $state<HTMLInputElement>();
  const describedBy = $derived(download.disabledReason || download.skipLine ? 'download-why' : undefined);
</script>

<header class="bar" class:started={batchStarted}>
  <a class="brand" href="/"><span class="mark" aria-hidden="true">M</span><span class="word">Margin</span></a>
  {#if batchStarted}
    <div class="chip-slot">{@render chip?.()}</div>
    <div class="actions">
      <button type="button" class="add" disabled={!canAdd} onclick={() => input?.click()}>
        <Icon name="file-plus" size={18} /><span class="add-text">Add PDFs</span>
      </button>
      <input bind:this={input} type="file" accept="application/pdf,.pdf" multiple hidden onchange={(e) => onadd(takeFiles(e))} />
      <span class="settings-slot">{@render settings?.()}</span>
      <button
        type="button"
        class="btn small dl"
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
  .chip-slot {
    display: flex;
    min-width: 0;
  }
  .actions {
    display: flex;
    gap: var(--space-1);
    margin-left: auto;
  }
  .settings-slot {
    display: contents;
  }
  @media (max-width: 40rem) {
    .bar {
      position: sticky;
      top: 0;
    }
    .brand {
      min-width: 44px;
      height: 44px;
      padding-right: 0;
      justify-content: center;
    }
    .word {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .bar.started {
      display: grid;
      grid-template-columns: 44px auto minmax(0, 1fr);
      gap: var(--space-1);
      height: auto;
      padding: var(--space-1) var(--space-2);
    }
    .bar.started .actions {
      display: contents;
    }
    .bar.started .brand {
      grid-area: 1 / 1;
    }
    .bar.started .chip-slot {
      grid-area: 1 / 2 / 2 / 4;
      align-items: center;
    }
    .add {
      grid-area: 2 / 1;
      width: 44px;
      padding: 0;
      justify-content: center;
    }
    .add-text {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .settings-slot :global(button) {
      grid-area: 2 / 2;
    }
    .dl {
      grid-area: 2 / 3;
      height: 44px;
      justify-content: center;
    }
  }
</style>
