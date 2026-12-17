<script lang="ts">
  import type { RuleSet } from '../../engine';
  import type { RuleSetError } from '../../ruleSets/validate';
  import FieldError from './sections/FieldError.svelte';
  import { errorFor } from './sections/types';

  let { ruleSet = $bindable(), errors }: { ruleSet: RuleSet; errors: RuleSetError[] } = $props();
</script>

<div class="name-fields" data-place="name">
  <label class="f-field">
    <span class="f-label">Name</span>
    <input class="f-input" data-field="name" aria-invalid={!!errorFor(errors, 'name')} bind:value={ruleSet.name} placeholder="e.g. CS2040 tutorials" autocomplete="off" />
  </label>
  <FieldError message={errorFor(errors, 'name')} />
  <label class="f-field">
    <span class="f-label">Description <span class="optional">optional</span></span>
    <textarea
      class="f-input"
      rows="2"
      value={ruleSet.description ?? ''}
      placeholder="e.g. Weekly tutorial sheets, labels like Q1."
      autocomplete="off"
      oninput={(e) => {
        const text = e.currentTarget.value;
        if (text.trim()) ruleSet.description = text;
        else delete ruleSet.description;
      }}
    ></textarea>
    <span class="f-help">Shown under the rule set’s name when someone picks it.</span>
  </label>
</div>

<style>
  .name-fields {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 18px 20px 20px;
    border-bottom: 1px solid var(--line-strong);
  }
  .optional {
    color: var(--muted);
    font-weight: 400;
  }
  textarea {
    min-height: 56px;
    resize: vertical;
  }
</style>
