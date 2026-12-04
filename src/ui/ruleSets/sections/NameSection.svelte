<script lang="ts">
  import FieldError from './FieldError.svelte';
  import { errorFor, type SectionProps } from './types';

  let { ruleSet = $bindable(), errors }: SectionProps = $props();
</script>

<label class="f-field">
  <span class="f-label">Name</span>
  <input class="f-input" bind:value={ruleSet.name} placeholder="CS2040 tutorials" />
</label>
<FieldError message={errorFor(errors, 'name')} />
<label class="f-field">
  <span class="f-label">Description (optional)</span>
  <input
    class="f-input"
    value={ruleSet.description ?? ''}
    placeholder="e.g. CS2040 tutorials, AY24/25"
    oninput={(e) => {
      const text = e.currentTarget.value;
      if (text.trim()) ruleSet.description = text;
      else delete ruleSet.description;
    }}
  />
</label>
