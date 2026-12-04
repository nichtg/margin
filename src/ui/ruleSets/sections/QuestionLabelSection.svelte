<script lang="ts">
  import type { NumberStyle } from '../../../engine';
  import HoverExample from '../HoverExample.svelte';
  import { labelExamples } from '../labelExamples';
  import FieldError from './FieldError.svelte';
  import { errorFor, type SectionProps } from './types';

  let { ruleSet = $bindable(), errors }: SectionProps = $props();
  const label = $derived(ruleSet.questionLabel);

  const numberStyles: { value: NumberStyle; text: string }[] = [
    { value: '1', text: '3' },
    { value: '1.', text: '3.' },
    { value: '1)', text: '3)' },
    { value: '(1)', text: '(3)' },
    { value: 'roman', text: 'iii or III' },
  ];
  const punctuationChoices = ['', ':', '.', ')', '-'];
  // Keep any punctuation a shared or older Rule Set uses, even if not offered by default.
  const punctuationOptions = $derived([
    ...punctuationChoices,
    ...label.trailingPunctuation.filter((p) => !punctuationChoices.includes(p)),
  ]);

  // The text as typed, so a trailing comma survives until the next word.
  // svelte-ignore state_referenced_locally
  let wordsText = $state(ruleSet.questionLabel.words.join(', '));

  function setWords(text: string) {
    wordsText = text;
    label.words = text
      .split(',')
      .map((w) => w.trim())
      .filter(Boolean);
  }

  function togglePunctuation(p: string) {
    const on = label.trailingPunctuation.includes(p);
    label.trailingPunctuation = on ? label.trailingPunctuation.filter((q) => q !== p) : [...label.trailingPunctuation, p];
  }

  function setAdvancedPattern(text: string) {
    if (text.trim()) label.advancedPattern = text;
    else delete label.advancedPattern;
  }
</script>

<div class="f-field">
  <span class="f-label"><label for="label-words">Label words</label> <HoverExample example={labelExamples.discussionN} /></span>
  <input id="label-words" class="f-input" value={wordsText} placeholder="Question, Q" oninput={(e) => setWords(e.currentTarget.value)} />
  <span class="f-help">Separate words with commas. Leave empty for bare numbers.</span>
</div>
<FieldError message={errorFor(errors, 'questionLabel.words')} />

<div class="f-field">
  <label class="f-label" for="number-style">Number style</label>
  <select id="number-style" class="f-input" bind:value={label.numberStyle}>
    {#each numberStyles as s (s.value)}
      <option value={s.value}>{s.text}</option>
    {/each}
  </select>
</div>

<div class="f-field">
  <span class="f-label"><span id="after-number">After the number</span> <HoverExample example={labelExamples.qn} /></span>
  <div class="f-toggles" role="group" aria-labelledby="after-number">
    {#each punctuationOptions as p (p)}
      <button type="button" class:word={p === ''} aria-pressed={label.trailingPunctuation.includes(p)} onclick={() => togglePunctuation(p)}>
        {p === '' ? 'nothing' : p}
      </button>
    {/each}
  </div>
</div>

<label class="f-check">
  <input type="checkbox" bind:checked={label.allowLetterSuffix} />
  <span>Allow a letter after the number, like 7A <HoverExample example={labelExamples.textbookNumbered} /></span>
</label>
<label class="f-check">
  <input type="checkbox" bind:checked={label.startOfLineOnly} />
  Only at the start of a line
</label>

<details class="advanced" open={!!label.advancedPattern}>
  <summary>Advanced pattern</summary>
  <div class="f-field">
    <label class="f-label" for="advanced-pattern">Regular expression</label>
    <input
      id="advanced-pattern"
      class="f-input code"
      value={label.advancedPattern ?? ''}
      placeholder="e.g. Q(\d+[A-Z]?)\)"
      oninput={(e) => setAdvancedPattern(e.currentTarget.value)}
    />
    <span class="f-help">Replaces the options above. The question number is the first group in brackets, or the first digits matched.</span>
  </div>
  <FieldError message={errorFor(errors, 'questionLabel.advancedPattern')} />
</details>

<style>
  .advanced summary {
    width: fit-content;
    font: 500 13px/32px var(--font-ui);
    color: var(--muted);
    border-radius: var(--radius-xs);
  }
  .advanced[open] summary {
    margin-bottom: var(--space-1);
  }
  @media (hover: hover) {
    .advanced summary:hover {
      color: var(--ink);
    }
  }
</style>
