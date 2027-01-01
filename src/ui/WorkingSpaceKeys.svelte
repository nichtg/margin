<script lang="ts">
  import { RadioGroup } from 'bits-ui';
  import type { WorkingSpaceAmount } from '../engine';
  import { workingSpaceAmounts } from './workingSpaceChoices';

  interface Props {
    value: WorkingSpaceAmount;
    onchange: (value: WorkingSpaceAmount) => void;
  }

  let { value, onchange }: Props = $props();

  const uid = $props.id();
</script>

<div class="f-field">
  <span class="f-label" id="{uid}-amount">Space under each question or sub-part</span>
  <RadioGroup.Root
    class="keys amounts"
    orientation="horizontal"
    aria-labelledby="{uid}-amount"
    {value}
    onValueChange={(v) => onchange(v as WorkingSpaceAmount)}
  >
    {#each workingSpaceAmounts as a (a.value)}
      <RadioGroup.Item class="key" value={a.value}>{a.text}</RadioGroup.Item>
    {/each}
  </RadioGroup.Root>
</div>

<style>
  .f-field :global(.amounts) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  @container (max-width: 320px) {
    .f-field :global(.amounts) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
