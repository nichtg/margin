<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { DownloadPlan } from '../../workspace';
  import Icon from '../Icon.svelte';

  interface Props {
    download: DownloadPlan;
    ondownload: () => void;
    notice?: Snippet;
  }

  let { download, ondownload, notice }: Props = $props();

  const ready = $derived(download.included > 0);
</script>

<div class="bar">
  {#if notice}<div class="notice">{@render notice()}</div>{/if}
  <p class="cap" id="download-why">{download.caption}</p>
  <button type="button" class={ready ? 'btn dl' : 'dl'} disabled={!!download.disabledReason} aria-describedby="download-why" onclick={ondownload}>
    <Icon name="download" size={20} /><span>{download.included === 1 ? 'Download worksheet' : 'Download worksheets'}</span>
  </button>
</div>

<style>
  .bar {
    position: sticky;
    bottom: 0;
    z-index: 2;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px 20px;
    padding: 14px max(var(--space-3), calc((100% - 42rem) / 2)) calc(14px + env(safe-area-inset-bottom));
    background: var(--surface);
    border-top: 1px solid var(--line-strong);
  }
  .notice {
    position: absolute;
    left: var(--space-3);
    bottom: calc(100% + var(--space-2));
  }
  .cap {
    flex: 1;
    margin: 0;
    font: 600 15px/1.45 var(--font-ui);
    color: var(--ink);
  }
  .dl {
    min-height: 48px;
    padding: 0 22px;
    font-size: 16px;
    font-weight: 600;
  }
  @media (max-width: 37.5rem) {
    .bar {
      flex-direction: column;
      align-items: stretch;
      gap: var(--space-1);
      padding: 10px var(--space-2) calc(10px + env(safe-area-inset-bottom));
    }
    .cap {
      font-size: 14px;
    }
    .notice {
      left: var(--space-1);
      right: var(--space-1);
      bottom: calc(100% + var(--space-1));
    }
  }
</style>
