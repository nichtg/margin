<script lang="ts">
  import HoverExample from '../HoverExample.svelte';
  import { labelExamples } from '../labelExamples';
  import ChoiceList from './ChoiceList.svelte';
  import FieldError from './FieldError.svelte';
  import { errorFor, type SectionProps } from './types';

  let { ruleSet = $bindable(), errors }: SectionProps = $props();

  const OFFERED_STYLES = ['(a)', 'a.', '(i)', '1.'];

  const styleOptions = [...new Set([...OFFERED_STYLES, ...ruleSet.subPartStyles])];
  const styleChoices = $derived(
    styleOptions.map((style) => ({ key: style, example: style, ticked: ruleSet.subPartStyles.includes(style), toggle: () => toggleStyle(style) })),
  );

  function toggleStyle(style: string) {
    const on = ruleSet.subPartStyles.includes(style);
    ruleSet.subPartStyles = on ? ruleSet.subPartStyles.filter((s) => s !== style) : [...ruleSet.subPartStyles, style];
  }
</script>

<div class="f-field">
  <span class="f-label"><span id="sub-part-styles">Sub-part styles</span> <HoverExample example={labelExamples.subpartsBracketed} name="sub-part styles" /></span>
  <ChoiceList labelledby="sub-part-styles" choices={styleChoices} />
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
