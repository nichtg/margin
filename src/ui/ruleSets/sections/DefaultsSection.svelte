<script lang="ts">
  import FrontMatterSwitch from '../../FrontMatterSwitch.svelte';
  import WorkingSpaceKeys from '../../WorkingSpaceKeys.svelte';
  import type { SectionProps } from './types';

  let { ruleSet = $bindable() }: SectionProps = $props();
</script>

<p class="f-help">Each batch made with this rule set starts with these. Changing them for one batch leaves the rule set as it is.</p>
<div class="defaults">
  <WorkingSpaceKeys value={ruleSet.defaults.workingSpace} onchange={(workingSpace) => (ruleSet.defaults.workingSpace = workingSpace)} />
  <FrontMatterSwitch checked={ruleSet.defaults.keepFrontMatter} onchange={(keepFrontMatter) => (ruleSet.defaults.keepFrontMatter = keepFrontMatter)} />
</div>

<style>
  .defaults {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
</style>
