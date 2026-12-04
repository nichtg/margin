<script lang="ts">
  import { RadioGroup } from 'bits-ui';
  import FieldError from './FieldError.svelte';
  import { errorFor, type SectionProps } from './types';

  let { ruleSet = $bindable(), errors }: SectionProps = $props();

  // Typed text survives trying other modes while editing.
  // svelte-ignore state_referenced_locally
  let text = $state(ruleSet.endMarker.mode === 'manual' ? ruleSet.endMarker.text : '');

  function setMode(mode: string) {
    if (mode === ruleSet.endMarker.mode) return;
    ruleSet.endMarker = mode === 'manual' ? { mode, text } : { mode: mode as 'auto' | 'none' };
  }

  function setText(typed: string) {
    text = typed;
    if (ruleSet.endMarker.mode === 'manual') ruleSet.endMarker.text = typed;
  }
</script>

<p class="f-help">Text that marks where the last question ends. Everything after it is left out.</p>
<RadioGroup.Root class="f-seg" orientation="horizontal" aria-label="End marker mode" value={ruleSet.endMarker.mode} onValueChange={setMode}>
  <RadioGroup.Item value="auto">Auto</RadioGroup.Item>
  <RadioGroup.Item value="manual">Manual</RadioGroup.Item>
  <RadioGroup.Item value="none">None</RadioGroup.Item>
</RadioGroup.Root>
{#if ruleSet.endMarker.mode === 'auto'}
  <p class="f-help">Finds lines like “END OF PAPER” or “Answers”.</p>
{:else if ruleSet.endMarker.mode === 'manual'}
  <label class="f-field">
    <span class="f-label">End marker text</span>
    <input class="f-input" value={text} placeholder="END OF PAPER" oninput={(e) => setText(e.currentTarget.value)} />
    <span class="f-help">Matches a line holding just these words. Case and punctuation are ignored.</span>
  </label>
  <FieldError message={errorFor(errors, 'endMarker.text')} />
{/if}
