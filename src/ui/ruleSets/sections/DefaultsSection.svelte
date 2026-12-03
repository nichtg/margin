<script lang="ts">
  import type { WorkingSpaceAmount } from '../../../engine';
  import type { SectionProps } from './types';

  let { ruleSet = $bindable() }: SectionProps = $props();

  const amounts: { value: WorkingSpaceAmount; text: string }[] = [
    { value: 'quarter', text: '¼ page' },
    { value: 'half', text: '½ page' },
    { value: 'full', text: '1 page' },
    { value: 'page', text: 'Own page' },
  ];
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
