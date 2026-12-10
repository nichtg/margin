<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { WorksheetOptions } from '../../engine';
  import BatchSettings from '../BatchSettings.svelte';
  import Icon from '../Icon.svelte';
  import Sheet from '../dialogs/Sheet.svelte';
  import RebuildStatus from './RebuildStatus.svelte';

  interface Props {
    options: WorksheetOptions;
    worksheets: number;
    rebuilding: number;
    onchange: (options: WorksheetOptions) => void;
    ruleSet: Snippet;
    open?: boolean;
  }

  let { options, worksheets, rebuilding, onchange, ruleSet, open = $bindable(false) }: Props = $props();
</script>

<Sheet title="Batch settings" bind:open>
  {#snippet trigger(props)}
    <button {...props} type="button" class="set-btn"><Icon name="tune" size={18} /><span>Settings</span></button>
  {/snippet}
  <div class="sub"><RebuildStatus {worksheets} {rebuilding} /></div>
  <div class="rule-set">{@render ruleSet()}</div>
  <BatchSettings {options} {onchange} />
</Sheet>

<style>
  .set-btn {
    display: none;
  }
  @media (max-width: 56.25rem) {
    .set-btn {
      display: inline-flex;
      height: 44px;
      padding: 0 var(--space-2) 0 14px;
    }
  }
  .sub,
  .rule-set {
    margin-bottom: var(--space-2);
  }
  .rule-set {
    display: flex;
    min-width: 0;
  }
</style>
