<script lang="ts">
  import { SUB_PART_STYLES } from '../../../engine/subParts';
  import HoverExample from '../HoverExample.svelte';
  import { labelExamples } from '../labelExamples';
  import FieldError from './FieldError.svelte';
  import { errorFor, type SectionProps } from './types';

  let { ruleSet = $bindable(), errors }: SectionProps = $props();

  // Keep any style a shared or older Rule Set lists, so the student can see and untick it.
  const styleOptions = $derived([
    ...SUB_PART_STYLES,
    ...ruleSet.subPartStyles.filter((s) => !(SUB_PART_STYLES as readonly string[]).includes(s)),
  ]);

  function toggleStyle(style: string, on: boolean) {
    const rest = ruleSet.subPartStyles.filter((s) => s !== style);
    ruleSet.subPartStyles = on ? [...rest, style] : rest;
  }
</script>

<fieldset>
  <legend>Sub-parts</legend>

  <div class="group">
    Sub-part styles <HoverExample example={labelExamples.subpartsBracketed} />
    {#each styleOptions as s (s)}
      <label class="inline">
        <input
          type="checkbox"
          checked={ruleSet.subPartStyles.includes(s)}
          onchange={(e) => toggleStyle(s, e.currentTarget.checked)}
        />
        {s}
      </label>
    {/each}
    <small>
      Found at the start of a line, or right after the Question Label on its line
      <HoverExample example={labelExamples.subpartSameLine} />. When styles nest, only the outermost counts.
    </small>
  </div>
  <FieldError message={errorFor(errors, 'subPartStyles')} />

  <div class="group">
    Split Policy: give each Sub-part its own Working Space in
    <label class="inline">
      <input type="checkbox" bind:checked={ruleSet.splitPolicy.structured} />
      structured Questions
    </label>
    <label class="inline">
      <input type="checkbox" bind:checked={ruleSet.splitPolicy.mcq} />
      multiple-choice Questions (options under each Sub-part)
      <HoverExample example={labelExamples.mcqStyle} />
    </label>
  </div>
</fieldset>
