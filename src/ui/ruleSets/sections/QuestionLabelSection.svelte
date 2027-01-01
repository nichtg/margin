<script lang="ts">
  import { tick, untrack } from 'svelte';
  import type { NumberStyle } from '../../../engine';
  import HoverExample from '../HoverExample.svelte';
  import { labelExamples } from '../labelExamples';
  import { exampleLabel } from '../summaries';
  import Icon from '../../Icon.svelte';
  import ChoiceList, { type Choice } from './ChoiceList.svelte';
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
  const symbols = $derived(label.trailingPunctuation.length ? [...new Set(label.trailingPunctuation)] : ['']);
  let untickedCustom = $state<string[]>([]);
  const customSymbols = $derived([...new Set([...symbols.filter((s) => !PRESET_SYMBOLS.includes(s)), ...untickedCustom])].sort());

  const endingChoice = (symbol: string): Choice => {
    const ticked = symbols.includes(symbol);
    return {
      key: `ending ${symbol}`,
      example: exampleLabel(label, symbol),
      ticked,
      locked: ticked && symbols.length === 1,
      toggle: () => (ticked ? untick(symbol) : tickEnding(symbol)),
    };
  };
  const customChoice = (symbol: string): Choice => ({ ...endingChoice(symbol), remove: () => removeCustom(symbol) });
  const letterChoice = (): Choice => ({
    key: 'letter',
    example: exampleLabel(label, '', true),
    ticked: label.allowLetterSuffix,
    toggle: () => (label.allowLetterSuffix = !label.allowLetterSuffix),
  });
  const looks = $derived([
    ...['', '.', ':'].map(endingChoice),
    letterChoice(),
    ...[')', '-'].map(endingChoice),
    ...customSymbols.map(customChoice),
  ]);
  const oneEndingLeft = $derived(!patternOn && symbols.length === 1);

  let wordsText = $state(ruleSet.questionLabel.words.join(', '));
  let addingOther = $state(false);
  let otherText = $state('');
  let otherRow = $state<HTMLElement>();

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

  function tickEnding(symbol: string) {
    untickedCustom = untickedCustom.filter((s) => s !== symbol);
    if (!symbols.includes(symbol)) label.trailingPunctuation = [...symbols, symbol];
  }

  function dropEnding(symbol: string) {
    label.trailingPunctuation = symbols.filter((s) => s !== symbol);
  }

  function untick(symbol: string) {
    if (!PRESET_SYMBOLS.includes(symbol)) untickedCustom = [...untickedCustom, symbol];
    dropEnding(symbol);
  }

  function removeCustom(symbol: string) {
    untickedCustom = untickedCustom.filter((s) => s !== symbol);
    if (symbols.includes(symbol)) dropEnding(symbol);
    void focusOther();
  }

  async function focusOther() {
    await tick();
    otherRow?.querySelector<HTMLElement>('input, button')?.focus();
  }

  function openOther() {
    addingOther = true;
    void focusOther();
  }

  function closeOther() {
    addingOther = false;
    otherText = '';
    void focusOther();
  }

  function addOther() {
    const symbol = otherText.trim();
    if (symbol && !/\s/.test(symbol)) tickEnding(symbol);
    closeOther();
  }

  function onOtherKey(e: KeyboardEvent) {
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Enter') addOther();
    else closeOther();
  }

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
  <ChoiceList labelledby="labels-look" choices={looks} disabled={patternOn} lockedReason="one-ending-left">
    {#snippet lastRow()}
      <div class="other" class:adding={addingOther} bind:this={otherRow}>
        {#if addingOther}
          <input
            class="f-input"
            aria-label="Symbol after the number"
            maxlength="3"
            placeholder="e.g. *"
            disabled={patternOn}
            bind:value={otherText}
            onkeydown={onOtherKey}
          />
          <button type="button" disabled={patternOn} onclick={addOther}>Add</button>
        {:else}
          <button type="button" class="open-other" disabled={patternOn} onclick={openOther}><Icon name="plus" size={16} />Other</button>
        {/if}
      </div>
    {/snippet}
  </ChoiceList>
  <div>
    <p id="one-ending-left" class="f-help" role="status">{oneEndingLeft ? 'Keep at least one.' : ''}</p>
    {#if patternOn}
      <p class="f-help">Off while an advanced pattern is filled in. Clear the pattern to use label words and these styles again.</p>
    {:else}
      <p class="f-help">The space after the word is optional: “{exampleLabel(label)}” also matches without it.</p>
    {/if}
  </div>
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
    flex: 1;
    display: flex;
    align-self: stretch;
    gap: 6px;
  }
  .other.adding {
    padding: 6px;
  }
  .other input {
    flex: 1;
    min-width: 0;
    font-family: var(--font-mono);
  }
  .other .open-other {
    flex: 1;
    justify-content: flex-start;
    gap: 11px;
    height: auto;
    min-height: 0;
    padding: 0 13px;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--muted);
    box-shadow: none;
    transform: none;
  }
  .other .open-other:focus-visible {
    outline-offset: -2px;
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
    .other .open-other:hover:not(:disabled) {
      background: color-mix(in srgb, var(--sunken) 55%, transparent);
      color: var(--ink);
    }
    .advanced summary:hover {
      color: var(--ink);
    }
  }
</style>
