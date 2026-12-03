<script lang="ts">
  import { workingSpaceAmounts as amounts } from '../../workingSpaceChoices';
  import type { SectionProps } from './types';

  let { ruleSet = $bindable() }: SectionProps = $props();
</script>

<fieldset>
  <legend>Defaults</legend>
  <label>
    Working Space under each Question
    <select bind:value={ruleSet.defaults.workingSpace}>
      {#each amounts as a (a.value)}
        <option value={a.value}>{a.text}</option>
      {/each}
    </select>
  </label>
  <label class="inline">
    <input type="checkbox" bind:checked={ruleSet.defaults.keepFrontMatter} />
    Keep Front Matter (cover page, instructions) in the Worksheet
  </label>
</fieldset>
