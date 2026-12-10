<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { WorksheetOptions } from '../../engine';
  import BatchSettings from '../BatchSettings.svelte';
  import RebuildStatus from './RebuildStatus.svelte';

  interface Props {
    options: WorksheetOptions;
    worksheets: number;
    rebuilding: number;
    onchange: (options: WorksheetOptions) => void;
    ruleSet: Snippet;
  }

  let { options, worksheets, rebuilding, onchange, ruleSet }: Props = $props();
</script>

<section class="settings" aria-labelledby="settings-title">
  <h2 class="label" id="settings-title">Batch settings</h2>
  <div class="rule-set">{@render ruleSet()}</div>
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
  .rule-set {
    display: flex;
    min-width: 0;
  }
</style>
