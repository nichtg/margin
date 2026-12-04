<script lang="ts">
  import type { WorksheetOptions } from '../../engine';
  import BatchSettings from '../BatchSettings.svelte';
  import Icon from '../Icon.svelte';
  import Sheet from '../dialogs/Sheet.svelte';
  import RebuildStatus from './RebuildStatus.svelte';

  interface Props {
    options: WorksheetOptions;
    // Worksheets the settings apply to, and how many of them are rebuilding now.
    worksheets: number;
    rebuilding: number;
    onchange: (options: WorksheetOptions) => void;
  }

  let { options, worksheets, rebuilding, onchange }: Props = $props();
</script>

<!-- Phones only: the batch settings open in a bottom sheet from a button beside Download. -->
<Sheet title="Batch settings">
  {#snippet trigger(props)}
    <button {...props} type="button" class="set-btn"><Icon name="tune" size={18} /><span>Settings</span></button>
  {/snippet}
  <div class="sub"><RebuildStatus {worksheets} {rebuilding} /></div>
  <BatchSettings {options} {onchange} />
</Sheet>

<style>
  .set-btn {
    display: none;
  }
  @media (max-width: 40rem) {
    .set-btn {
      display: inline-flex;
      height: 44px;
      padding: 0 var(--space-2) 0 14px;
    }
  }
  .sub {
    margin-bottom: var(--space-2);
  }
</style>
