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
  let wordsText = $state(ruleSet.questionLabel.words.join(', '));

  function setWords(text: string) {
    wordsText = text;
    label.words = text
      .split(',')
      .map((w) => w.trim())
      .filter(Boolean);
  }

  function togglePunctuation(p: string, on: boolean) {
    const rest = label.trailingPunctuation.filter((q) => q !== p);
    label.trailingPunctuation = on ? [...rest, p] : rest;
  }

  function setAdvancedPattern(text: string) {
    if (text.trim()) label.advancedPattern = text;
    else delete label.advancedPattern;
  }
</script>

<fieldset>
  <legend>Question Labels</legend>

  <label>
    Label words <HoverExample example={labelExamples.discussionN} />
    <input value={wordsText} placeholder="Question, Q" oninput={(e) => setWords(e.currentTarget.value)} />
    <small>Separate words with commas. Leave empty for bare numbers.</small>
  </label>
  <FieldError message={errorFor(errors, 'questionLabel.words')} />

  <label>
    Number style <HoverExample example={labelExamples.nDot} />
    <select bind:value={label.numberStyle}>
      {#each numberStyles as s (s.value)}
        <option value={s.value}>{s.text}</option>
      {/each}
    </select>
  </label>

  <div class="group">
    After the number <HoverExample example={labelExamples.qn} />
    {#each punctuationOptions as p (p)}
      <label class="inline">
        <input
          type="checkbox"
          checked={label.trailingPunctuation.includes(p)}
          onchange={(e) => togglePunctuation(p, e.currentTarget.checked)}
        />
        {p === '' ? 'nothing' : `"${p}"`}
      </label>
    {/each}
  </div>

  <label class="inline">
    <input type="checkbox" bind:checked={label.allowLetterSuffix} />
    Allow a letter after the number, like 7A
    <HoverExample example={labelExamples.textbookNumbered} />
  </label>

  <label class="inline">
    <input type="checkbox" bind:checked={label.startOfLineOnly} />
    Only at the start of a line
    <HoverExample example={labelExamples.discussionN} />
  </label>

  <details open={!!label.advancedPattern}>
    <summary>Advanced pattern</summary>
    <label>
      Regular expression <HoverExample example={labelExamples.textbookNumbered} />
      <input
        class="code"
        value={label.advancedPattern ?? ''}
        placeholder="e.g. Q(\d+[A-Z]?)\)"
        oninput={(e) => setAdvancedPattern(e.currentTarget.value)}
      />
      <small>
        Replaces the options above. The Question number is the first group in brackets, or the first digits matched.
      </small>
    </label>
    <FieldError message={errorFor(errors, 'questionLabel.advancedPattern')} />
  </details>
</fieldset>

<style>
  .code {
    font-family: ui-monospace, monospace;
  }
</style>
