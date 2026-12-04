<script lang="ts">
  import { SUB_PART_STYLES } from '../../../engine/subParts';
  import HoverExample from '../HoverExample.svelte';
  import { labelExamples } from '../labelExamples';
  import FieldError from './FieldError.svelte';
  import { errorFor, type SectionProps } from './types';

  let { ruleSet = $bindable(), errors }: SectionProps = $props();

  // Keep any style a shared or older Rule Set lists, so the student can see and turn it off.
  const styleOptions = $derived([
    ...SUB_PART_STYLES,
    ...ruleSet.subPartStyles.filter((s) => !(SUB_PART_STYLES as readonly string[]).includes(s)),
  ]);

  function toggleStyle(style: string) {
    const on = ruleSet.subPartStyles.includes(style);
    ruleSet.subPartStyles = on ? ruleSet.subPartStyles.filter((s) => s !== style) : [...ruleSet.subPartStyles, style];
  }
</script>

<div class="f-field">
  <span class="f-label"><span id="sub-part-styles">Sub-part styles</span> <HoverExample example={labelExamples.subpartsBracketed} /></span>
  <div class="f-toggles" role="group" aria-labelledby="sub-part-styles">
    {#each styleOptions as s (s)}
      <button type="button" aria-pressed={ruleSet.subPartStyles.includes(s)} onclick={() => toggleStyle(s)}>{s}</button>
    {/each}
  </div>
  <span class="f-help">
    Found at the start of a line, or right after the question label on its line
    <HoverExample example={labelExamples.subpartSameLine} />. When styles nest, only the outermost counts.
  </span>
</div>
<FieldError message={errorFor(errors, 'subPartStyles')} />

<div class="f-field">
  <span class="f-label">Give each sub-part its own working space in</span>
  <label class="f-check">
    <input type="checkbox" bind:checked={ruleSet.splitPolicy.structured} />
    Structured questions
  </label>
  <label class="f-check">
    <input type="checkbox" bind:checked={ruleSet.splitPolicy.mcq} />
    <span>Multiple-choice questions <HoverExample example={labelExamples.mcqStyle} /></span>
  </label>
</div>
