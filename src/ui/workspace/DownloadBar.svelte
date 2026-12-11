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

<div class="foot">
  {#if notice}<div class="notice">{@render notice()}</div>{/if}
  <p class="cap" class:ready id="download-why">{download.caption}</p>
  <button type="button" class={ready ? 'btn dl' : 'dl'} disabled={!!download.disabledReason} aria-describedby="download-why" onclick={ondownload}>
    <Icon name="download" size={20} /><span>{download.included === 1 ? 'Download worksheet' : 'Download worksheets'}</span>
  </button>
</div>

<style>
  .foot {
    position: sticky;
    bottom: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px 20px;
    margin: 0 calc(-1 * var(--space-4) - 1.5px) calc(-28px - 1.5px);
    padding: 14px calc(var(--space-4) + 1.5px) calc(14px + 1.5px + env(safe-area-inset-bottom));
    background: var(--grain), var(--surface);
    border-top: 1px solid var(--line-strong);
    border-radius: 0 0 var(--radius-sm) var(--radius-sm);
  }
  .notice {
    position: absolute;
    left: var(--space-3);
    bottom: calc(100% + var(--space-2));
  }
  .cap {
    flex: 1;
    max-width: 46ch;
    margin: 0;
    font: 15px/1.45 var(--font-ui);
    color: var(--ink-2);
  }
  .cap.ready {
    color: var(--ink);
    font-weight: 650;
  }
  .dl {
    min-height: 48px;
    padding: 0 22px;
    font-size: 16px;
    font-weight: 600;
  }
  @media (min-width: 90rem) {
    .notice {
      position: fixed;
      left: var(--space-3);
      bottom: var(--space-3);
    }
    .notice :global(.toast) {
      max-width: clamp(18rem, calc((100vw - 46rem) / 2 - 48px), 28rem);
    }
  }
  @media (max-width: 40rem) {
    .foot {
      margin: 0 -14px;
      padding: 10px 14px calc(10px + env(safe-area-inset-bottom));
      border-radius: 0;
    }
    .notice {
      left: 14px;
      right: 14px;
      bottom: calc(100% + var(--space-1));
    }
  }
  @media (width < 37.5rem) {
    .foot {
      flex-direction: column;
      align-items: stretch;
      gap: var(--space-1);
    }
    .cap {
      max-width: none;
      font-size: 14px;
      line-height: 1.4;
    }
  }
</style>
