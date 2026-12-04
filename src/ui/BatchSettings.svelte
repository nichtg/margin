<script lang="ts">
  import type { WorksheetOptions } from '../engine';
  import { workingSpaceAmounts, workingSpaceStyles } from './workingSpaceChoices';

  // Settings for this Batch only; the caller pre-fills them from the Rule Set's defaults.
  let { options = $bindable(), disabled = false }: { options: WorksheetOptions; disabled?: boolean } = $props();
</script>

<fieldset class="batch-settings" {disabled}>
  <legend>This Batch</legend>
  <label>
    Working Space under each Question
    <select bind:value={options.workingSpace}>
      {#each workingSpaceAmounts as a (a.value)}
        <option value={a.value}>{a.text}</option>
      {/each}
    </select>
  </label>
  <label>
    Working Space style
    <select bind:value={options.workingSpaceStyle}>
      {#each workingSpaceStyles as s (s.value)}
        <option value={s.value}>{s.text}</option>
      {/each}
    </select>
  </label>
  <label class="inline">
    <input type="checkbox" bind:checked={options.keepFrontMatter} />
    Keep Front Matter (cover page, instructions) at the start
  </label>
</fieldset>

<style>
  .batch-settings {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    margin: 0;
    background: var(--surface);
  }
  label {
    display: flex;
    flex-direction: column;
    gap: var(--space-half);
    font-size: 14px;
  }
  label.inline {
    flex-direction: row;
    align-items: center;
    gap: var(--space-1);
  }
</style>
