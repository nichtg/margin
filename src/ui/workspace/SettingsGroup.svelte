<script lang="ts">
  import type { WorksheetOptions } from '../../engine';
  import BatchSettings from '../BatchSettings.svelte';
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

<section class="settings" aria-labelledby="settings-title">
  <h2 class="label" id="settings-title">Batch settings</h2>
  <RebuildStatus {worksheets} {rebuilding} />
  <BatchSettings {options} {onchange} />
</section>

<style>
  .settings {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: var(--space-2);
    border-top: 1px solid var(--line);
  }
  h2 {
    margin: 0;
  }
</style>
