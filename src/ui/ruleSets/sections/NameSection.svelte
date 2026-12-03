<script lang="ts">
  import Problem from './Problem.svelte';
  import { problemFor, type SectionProps } from './types';

  let { ruleSet = $bindable(), problems }: SectionProps = $props();
</script>

<fieldset>
  <legend>Name</legend>
  <label>
    Name
    <input bind:value={ruleSet.name} placeholder="CS2040 tutorials" />
  </label>
  <Problem message={problemFor(problems, 'name')} />
  <label>
    Description (optional)
    <input
      value={ruleSet.description ?? ''}
      placeholder="e.g. CS2040 tutorials, AY24/25"
      oninput={(e) => {
        const text = e.currentTarget.value;
        if (text.trim()) ruleSet.description = text;
        else delete ruleSet.description;
      }}
    />
  </label>
</fieldset>
