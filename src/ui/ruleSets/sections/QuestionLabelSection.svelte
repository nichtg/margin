<script lang="ts">
  import { tick, untrack } from 'svelte';
  import type { NumberStyle } from '../../../engine';
  import HoverExample from '../HoverExample.svelte';
  import { labelExamples } from '../labelExamples';
  import { exampleLabel } from '../summaries';
  import LabelChoices from '../../prototype/LabelChoices.svelte';
  import { proto } from '../../prototype/state.svelte';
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
  const PRESET_SYMBOLS = ['', '.', ':', ')', '-'];

  const patternOn = $derived(!!label.advancedPattern?.trim());
  const symbols = $derived(label.trailingPunctuation.length ? label.trailingPunctuation : ['']);
  const customSymbols = $derived(symbols.filter((p) => !PRESET_SYMBOLS.includes(p)));

  interface Look {
    key: string;
    text: string;
    pressed: boolean;
    toggle: () => void;
  }

  const symbolLook = (symbol: string): Look => ({
    key: symbol,
    text: exampleLabel(label, symbol),
    pressed: symbols.includes(symbol),
    toggle: () => toggleSymbol(symbol),
  });
  const letterLook = (): Look => ({
    key: 'letter',
    text: exampleLabel(label, '', true),
    pressed: label.allowLetterSuffix,
    toggle: () => (label.allowLetterSuffix = !label.allowLetterSuffix),
  });
  const looks = $derived([symbolLook(''), symbolLook('.'), symbolLook(':'), letterLook(), symbolLook(')'), symbolLook('-')]);

  let wordsText = $state(ruleSet.questionLabel.words.join(', '));
  let addingOther = $state(false);
  let otherText = $state('');
  let otherButton: HTMLButtonElement | undefined = $state();

  const wordsIn = (text: string) =>
    text
      .split(',')
      .map((w) => w.trim())
      .filter(Boolean);

  function setWords(text: string) {
    wordsText = text;
    label.words = wordsIn(text);
  }

  $effect(() => {
    const words = label.words.join(', ');
    untrack(() => {
      if (wordsIn(wordsText).join(', ') !== words) wordsText = words;
    });
  });

  function toggleSymbol(symbol: string) {
    label.trailingPunctuation = symbols.includes(symbol) ? symbols.filter((q) => q !== symbol) : [...symbols, symbol];
  }

  async function closeOther() {
    addingOther = false;
    otherText = '';
    await tick();
    otherButton?.focus();
  }

  function addOther() {
    const symbol = otherText.trim();
    if (symbol && !/\s/.test(symbol) && !symbols.includes(symbol)) label.trailingPunctuation = [...symbols, symbol];
    closeOther();
  }

  function onOtherKey(e: KeyboardEvent) {
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Enter') addOther();
    else closeOther();
  }

  const focusOnMount = (node: HTMLElement) => node.focus();

  function setAdvancedPattern(text: string) {
    if (text.trim()) label.advancedPattern = text;
    else delete label.advancedPattern;
  }
</script>

<div class="f-field">
  <span class="f-label"><label for="label-words">Label words</label> <HoverExample example={labelExamples.discussionN} name="label words" /></span>
  <input id="label-words" class="f-input" data-field="questionLabel.words" aria-invalid={!!errorFor(errors, 'questionLabel.words')} value={wordsText} placeholder="e.g. Question, Q" disabled={patternOn} oninput={(e) => setWords(e.currentTarget.value)} />
  <span class="f-help">Separate words with commas. Leave empty for bare numbers.</span>
</div>
<FieldError message={errorFor(errors, 'questionLabel.words')} />

<div class="f-field">
  <label class="f-label" for="number-style">Number style</label>
  <select id="number-style" class="f-input" bind:value={label.numberStyle} disabled={patternOn}>
    {#each numberStyles as s (s.value)}
      <option value={s.value}>{s.text}</option>
    {/each}
  </select>
</div>

<div class="f-field">
  <span class="f-label"><span id="labels-look">Labels look like</span> <HoverExample example={labelExamples.qn} name="labels look like" /></span>
  {#if proto.labels !== 'buttons'}
    <LabelChoices
      mode={proto.labels}
      labelledby="labels-look"
      disabled={patternOn}
      choices={[
        ...looks.map((l) => ({ key: l.key, text: l.text, on: l.pressed, toggle: l.toggle })),
        ...customSymbols.map((s) => ({ key: s, text: exampleLabel(label, s), on: true, custom: true, toggle: () => toggleSymbol(s) })),
      ]}
      describe={(s) => exampleLabel(label, s)}
      onadd={(s) => !symbols.includes(s) && toggleSymbol(s)}
    />
  {:else}
  <div class="f-toggles" role="group" aria-labelledby="labels-look">
    {#each looks as look (look.key)}
      <button type="button" aria-pressed={look.pressed} disabled={patternOn} onclick={look.toggle}>{look.text}</button>
    {/each}
    {#each customSymbols as symbol (symbol)}
      {@const text = exampleLabel(label, symbol)}
      <button type="button" class="custom" aria-pressed="true" aria-label="Remove {text}" disabled={patternOn} onclick={() => toggleSymbol(symbol)}>
        {text} <span class="remove" aria-hidden="true">×</span>
      </button>
    {/each}
    {#if addingOther}
      <span class="other">
        <input
          class="f-input"
          aria-label="Symbol after the number"
          maxlength="3"
          placeholder="e.g. *"
          bind:value={otherText}
          onkeydown={onOtherKey}
          {@attach focusOnMount}
        />
        <button type="button" onclick={addOther}>Add</button>
      </span>
    {:else}
      <button type="button" bind:this={otherButton} disabled={patternOn} onclick={() => (addingOther = true)}>+ Other</button>
    {/if}
  </div>
  {/if}
  {#if patternOn}
    <p class="disabled-note">Off while an advanced pattern is filled in. Clear the pattern to use label words and these styles again.</p>
  {:else}
    <span class="f-help">The space after the word is optional: “{exampleLabel(label)}” also matches without it.</span>
  {/if}
</div>

<label class="f-check">
  <input type="checkbox" bind:checked={label.startOfLineOnly} />
  Only at the start of a line
</label>

<details class="advanced">
  <summary>Advanced pattern</summary>
  <div class="f-field">
    <label class="f-label" for="advanced-pattern">Regular expression</label>
    <input
      id="advanced-pattern"
      data-field="questionLabel.advancedPattern"
      aria-invalid={!!errorFor(errors, 'questionLabel.advancedPattern')}
      class="f-input code"
      value={label.advancedPattern ?? ''}
      placeholder="e.g. Q(\d+[A-Z]?)\)"
      oninput={(e) => setAdvancedPattern(e.currentTarget.value)}
    />
    <span class="f-help">Replaces label words and the label looks. The question number is the first group in brackets, or the first digits matched.</span>
  </div>
  <FieldError message={errorFor(errors, 'questionLabel.advancedPattern')} />
</details>

<style>
  .other {
    display: inline-flex;
    gap: 6px;
  }
  .other input {
    width: 7em;
    height: 40px;
    font-family: var(--font-mono);
  }
  .remove {
    margin-left: var(--space-half);
    color: var(--muted);
  }
  .disabled-note {
    margin: var(--space-half) 0 0;
    font-size: 12px;
    color: var(--muted);
  }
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
