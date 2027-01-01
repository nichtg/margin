<script lang="ts">
  import HoverExample from '../HoverExample.svelte';
  import { labelExamples } from '../labelExamples';
  import LabelChoices from '../../prototype/LabelChoices.svelte';
  import { proto } from '../../prototype/state.svelte';
  import FieldError from './FieldError.svelte';
  import { errorFor, type SectionProps } from './types';

  let { ruleSet = $bindable(), errors }: SectionProps = $props();

  const OFFERED_STYLES = ['(a)', 'a.', '(i)', '1.'];

  const styleOptions = $derived([...OFFERED_STYLES, ...ruleSet.subPartStyles.filter((s) => !OFFERED_STYLES.includes(s))]);

  function toggleStyle(style: string) {
    const on = ruleSet.subPartStyles.includes(style);
    ruleSet.subPartStyles = on ? ruleSet.subPartStyles.filter((s) => s !== style) : [...ruleSet.subPartStyles, style];
  }
</script>

<div class="f-field">
  <span class="f-label"><span id="sub-part-styles">Sub-part styles</span> <HoverExample example={labelExamples.subpartsBracketed} name="sub-part styles" /></span>
  {#if proto.labels !== 'buttons'}
    <LabelChoices mode={proto.labels} labelledby="sub-part-styles" choices={styleOptions.map((s) => ({ key: s, text: s, on: ruleSet.subPartStyles.includes(s), toggle: () => toggleStyle(s) }))} />
  {:else}
  <div class="f-toggles" role="group" aria-labelledby="sub-part-styles">
    {#each styleOptions as s (s)}
      <button type="button" aria-pressed={ruleSet.subPartStyles.includes(s)} onclick={() => toggleStyle(s)}>{s}</button>
    {/each}
  </div>
  {/if}
  <span class="f-help">
    Found at the start of a line, or right after the question label on its line
    <HoverExample example={labelExamples.subpartSameLine} name="a sub-part on the label’s line" />. When styles nest, only the outermost counts.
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
    <span>Multiple-choice questions <HoverExample example={labelExamples.mcqStyle} name="multiple-choice questions" /></span>
  </label>
</div>
