<script lang="ts">
  import { workingSpaceAmounts as amounts } from '../../workingSpaceChoices';
  import type { SectionProps } from './types';

  let { ruleSet = $bindable() }: SectionProps = $props();
</script>

<label class="f-field">
  <span class="f-label">Working space under each question</span>
  <select class="f-input" bind:value={ruleSet.defaults.workingSpace}>
    {#each amounts as a (a.value)}
      <option value={a.value}>{a.text}</option>
    {/each}
  </select>
  <span class="f-help">Each batch starts with this. You can change it before you drop.</span>
</label>
<label class="f-check">
  <input type="checkbox" bind:checked={ruleSet.defaults.keepFrontMatter} />
  Keep the cover page and instructions
</label>
