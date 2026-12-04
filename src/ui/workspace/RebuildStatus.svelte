<script lang="ts">
  import Icon from '../Icon.svelte';

  interface Props {
    // Worksheets the batch settings apply to, and how many of them are rebuilding now.
    worksheets: number;
    rebuilding: number;
  }

  let { worksheets, rebuilding }: Props = $props();

  const idle = $derived(
    worksheets === 1
      ? 'Applies to this worksheet. Changing a setting rebuilds it.'
      : `Applies to all ${worksheets} worksheets. Changing a setting rebuilds them.`,
  );
  const busy = $derived(`Rebuilding ${rebuilding} ${rebuilding === 1 ? 'worksheet' : 'worksheets'}. Download waits for it.`);
</script>

<p class="status" class:busy={rebuilding > 0} role="status">
  {#if rebuilding > 0}
    <span class="spin" aria-hidden="true"><Icon name="refresh" size={14} /></span>{busy}
  {:else}
    {idle}
  {/if}
</p>

<style>
  /* Two lines tall whatever it says, so the controls below never move when a rebuild starts or ends. */
  .status {
    height: 40px;
    margin: 0;
    overflow: hidden;
    color: var(--muted);
    font-size: 13px;
    line-height: 20px;
  }
  .status.busy {
    color: var(--ink);
  }
  .spin {
    display: inline-flex;
    vertical-align: -2px;
    margin-right: 6px;
    animation: spin 1s linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
