<script lang="ts">
  import { Switch } from 'bits-ui';
  import type { Plan, PlannedQuestion } from '../../engine/types';
  import Icon from '../Icon.svelte';
  import { pageRange, questionWarnings } from './editor';

  interface Props {
    plan: Plan;
    question: PlannedQuestion;
    // True while the worksheet rebuilds; changes wait for it.
    busy: boolean;
    onsplit: (split: boolean) => void;
    ondiscard: (discarded: boolean) => void;
    // Clears the selection, back to the batch settings.
    onback: () => void;
  }

  let { plan, question, busy, onsplit, ondiscard, onback }: Props = $props();

  const uid = $props.id();
  const warnings = $derived(questionWarnings(plan, question));
</script>

<div class="band">
  <button type="button" class="back" aria-label="Back to batch settings" aria-keyshortcuts="Escape" onclick={onback}>
    <Icon name="arrow-left" size={18} />
  </button>
  <h2 class="name">{question.labelText}</h2>
  <span class="pages">{pageRange(question)}</span>
</div>

{#each warnings as warning, i (i)}
  <p class="callout"><Icon name="alert" size={16} /><span>{warning}</span></p>
{/each}

{#if question.discarded}
  <div class="group">
    <p class="hint">Not a question: its content joins the question before it.</p>
    <button type="button" disabled={busy} onclick={() => ondiscard(false)}>Make it a question again</button>
  </div>
{:else}
  <div class="group">
    {#if question.subParts.length}
      <Switch.Root class="row" aria-labelledby="{uid}-split" checked={question.split} disabled={busy} onCheckedChange={onsplit}>
        <span id="{uid}-split">Split at sub-parts</span>
        <span class="f-switch" class:on={question.split} aria-hidden="true"></span>
      </Switch.Root>
    {/if}
    <p class="hint">Move <kbd>M</kbd> changes where it starts or ends. Split <kbd>S</kbd> cuts it in two.</p>
  </div>
  <div class="discard">
    <button type="button" class="tertiary" disabled={busy} onclick={() => ondiscard(true)}><Icon name="trash" size={16} />Not a question</button>
  </div>
{/if}

<style>
  .band {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 52px;
    padding: 0 var(--space-2);
    border-bottom: 1px solid var(--line);
    margin-bottom: var(--space-2);
  }
  .back {
    display: grid;
    place-items: center;
    flex: none;
    width: 36px;
    height: 36px;
    min-height: 0;
    margin-left: calc(-1 * var(--space-1));
    padding: 0;
    border: 0;
    background: transparent;
    box-shadow: none;
  }
  @media (hover: hover) {
    .back:hover {
      background: var(--sunken);
      box-shadow: none;
      transform: none;
    }
  }
  .name {
    flex: 1;
    min-width: 0;
    margin: 0;
    font: 500 18px/1.2 var(--font-display);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pages {
    flex: none;
    font-size: 13px;
    color: var(--muted);
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .callout {
    display: flex;
    gap: var(--space-1);
    margin: 0 var(--space-2) var(--space-2);
    padding: 12px;
    background: var(--warn-soft);
    color: var(--warn-ink);
    border-radius: var(--radius-sm);
    font-size: 13px;
    line-height: 20px;
  }
  .callout :global(.icon) {
    flex: none;
    margin-top: 2px;
  }
  .group {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-2);
    padding: 0 var(--space-2) var(--space-2);
  }
  .group :global(.row) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    align-self: stretch;
    gap: 12px;
    min-height: 44px;
    height: auto;
    margin: calc(-1 * var(--space-half)) calc(-1 * var(--space-1));
    padding: var(--space-half) var(--space-1);
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    box-shadow: none;
    color: var(--ink);
    font: 14px/20px var(--font-ui);
    text-align: left;
  }
  @media (hover: hover) {
    .group :global(.row:hover:not(:disabled)) {
      background: var(--sunken);
      box-shadow: none;
      transform: none;
    }
  }
  .hint {
    margin: 0;
    font-size: 13px;
    line-height: 20px;
    color: var(--muted);
  }
  kbd {
    display: inline-block;
    min-width: 18px;
    padding: 0 4px;
    border: 1px solid var(--line-strong);
    border-bottom-width: 2px;
    border-radius: 4px;
    background: var(--raised);
    color: var(--ink);
    font: 600 11px/16px var(--font-ui);
    text-align: center;
    box-sizing: border-box;
  }
  /* A quiet tertiary action: plain text until hovered, then the danger colour. */
  .discard {
    padding: var(--space-2) var(--space-1);
  }
  .tertiary {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    height: 36px;
    min-height: 0;
    padding: 0 var(--space-1);
    border: 0;
    background: transparent;
    box-shadow: none;
    color: var(--muted);
    font: 500 14px/1 var(--font-ui);
  }
  @media (hover: hover) {
    .tertiary:hover:not(:disabled) {
      color: var(--danger);
      background: var(--danger-soft);
      box-shadow: none;
      transform: none;
    }
  }
  .tertiary:focus-visible {
    color: var(--danger);
  }
</style>
