<script lang="ts">
  import { Switch, Toolbar } from 'bits-ui';
  import type { Plan, PlannedQuestion } from '../../engine/types';
  import type { Edge, StepDirection } from '../../engine/boundaries';
  import Icon from '../Icon.svelte';
  import EdgeSteps from './EdgeSteps.svelte';
  import { isShortcut, pageRange, QUESTION_KEYS, questionWarnings, splitsAtEvery, subPartBoundaries, UNDO_KEYS } from './editor';

  interface Props {
    plan: Plan;
    question: PlannedQuestion;
    rebuilding: boolean;
    moving: boolean;
    onmove: () => void;
    onsubparts: (splits: Record<number, boolean>) => void;
    ondiscard: (discarded: boolean) => void;
    onback: () => void;
    onrename?: (name: string) => void;
    onundo?: () => void;
    canStep?: (edge: Edge, direction: StepDirection) => boolean;
    onstep?: (edge: Edge, direction: StepDirection) => void;
  }

  let { plan, question, rebuilding, moving, onmove, onsubparts, ondiscard, onback, onrename, onundo, canStep, onstep }: Props = $props();

  const uid = $props.id();
  const warnings = $derived(questionWarnings(plan, question));
  const boundaries = $derived(subPartBoundaries(question));
  const canSplit = $derived(boundaries.some((b) => !b.split));
  const canMerge = $derived(boundaries.some((b) => b.split));
  const setEvery = (split: boolean) => onsubparts(splitsAtEvery(question, split));

  function onkey(e: KeyboardEvent) {
    if (question.discarded || !isShortcut(e)) return;
    const key = e.key.toUpperCase();
    if (key === QUESTION_KEYS.move) onmove();
    else if (key === QUESTION_KEYS.split && canSplit && !rebuilding) setEvery(true);
    else return;
    e.preventDefault();
  }
</script>

<svelte:window onkeydown={onkey} />

<div class="band">
  <button type="button" class="back" aria-label="Back to batch settings" aria-keyshortcuts="Escape" onclick={onback}>
    <Icon name="arrow-left" size={18} />
  </button>
  {#if question.byHand}
    <h2 class="name qname" data-value={question.labelText}>
      <input
        value={question.labelText}
        aria-label="Question name"
        spellcheck="false"
        disabled={rebuilding}
        onchange={(e) => onrename?.(e.currentTarget.value)}
        onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <span class="pencil" aria-hidden="true"><Icon name="edit" size={15} /></span>
    </h2>
  {:else}
    <h2 class="name">{question.labelText}</h2>
  {/if}
  <span class="pages">{pageRange(question)}</span>
</div>

{#if question.byHand}
  <p class="byhand">Marked by hand. You can rename it.</p>
{/if}

{#each warnings as warning, i (i)}
  <p class="callout"><Icon name="alert" size={16} /><span>{warning}</span></p>
{/each}

{#if question.discarded}
  <div class="group">
    <p class="hint">Not a question: its content joins the question before it.</p>
    <button type="button" disabled={rebuilding} onclick={() => ondiscard(false)}>Make it a question again</button>
  </div>
{:else}
  <Toolbar.Root aria-label="Question tools">
    {#snippet child({ props: bar })}
      <div {...bar} class="actions">
        {@render action('Move', 'move-v', onmove, { keys: QUESTION_KEYS.move, pressed: moving })}
        {@render action('Split', 'scissors', () => setEvery(true), { keys: QUESTION_KEYS.split, disabled: !canSplit || rebuilding })}
        {@render action('Merge', 'merge', () => setEvery(false), { disabled: !canMerge || rebuilding })}
        {@render action('Undo', 'undo', () => onundo?.(), { shortcut: UNDO_KEYS, disabled: !onundo || rebuilding })}
        <Toolbar.Button disabled={rebuilding}>
          {#snippet child({ props })}
            <button {...props} type="button" class="tertiary" onclick={() => ondiscard(true)}>Not a question</button>
          {/snippet}
        </Toolbar.Button>
      </div>
    {/snippet}
  </Toolbar.Root>
  <div class="group">
    {#if moving && canStep && onstep}
      <div class="steps"><EdgeSteps name={question.labelText} disabled={rebuilding} {canStep} {onstep} /></div>
    {/if}
    {#if boundaries.length > 1}
      <div class="boundaries" role="group" aria-label="Sub-parts">
        {#each boundaries as b (b.subPartIndex)}
          <Switch.Root class="row" aria-labelledby="{uid}-at-{b.subPartIndex}" checked={b.split} disabled={rebuilding} onCheckedChange={(split) => onsubparts({ [b.subPartIndex]: split })}>
            <span id="{uid}-at-{b.subPartIndex}">Split at {b.label}</span>
            <span class="f-switch" class:on={b.split} aria-hidden="true"></span>
          </Switch.Root>
        {/each}
      </div>
    {/if}
    <p class="hint">Move <kbd>{QUESTION_KEYS.move}</kbd> changes where it starts or ends. Split <kbd>{QUESTION_KEYS.split}</kbd> gives each sub-part its own working space; Merge makes them share one.</p>
    {#if question.byHand}
      <p class="hint">With Mark questions <kbd>Q</kbd> on, click inside this question where a sub-part starts.</p>
    {/if}
  </div>
{/if}

{#snippet action(label: string, icon: 'move-v' | 'scissors' | 'merge' | 'undo', onclick: () => void, state: { keys?: string; shortcut?: string; pressed?: boolean; disabled?: boolean })}
  <Toolbar.Button disabled={state.disabled}>
    {#snippet child({ props })}
      <button {...props} type="button" class="act" class:on={state.pressed} aria-pressed={state.pressed} aria-keyshortcuts={state.keys ?? state.shortcut} {onclick}>
        <Icon name={icon} size={16} />{label}
        {#if state.keys}<kbd aria-hidden="true">{state.keys}</kbd>{/if}
      </button>
    {/snippet}
  </Toolbar.Button>
{/snippet}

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
  .qname {
    position: relative;
    flex: 0 1 auto;
    display: inline-grid;
    margin-left: -6px;
    overflow: visible;
  }
  .qname::after,
  .qname input {
    grid-area: 1 / 1;
    padding: 0 30px 0 6px;
    border: 1px solid transparent;
    font: 500 18px/1 var(--font-display);
  }
  .qname::after {
    content: attr(data-value) ' ';
    visibility: hidden;
    white-space: pre;
    overflow: hidden;
    height: 0;
  }
  .qname input {
    width: 100%;
    min-width: 0;
    height: 36px;
    box-sizing: border-box;
    border-radius: var(--radius-xs);
    background: transparent;
    box-shadow: none;
    color: var(--ink);
    text-overflow: ellipsis;
    transition:
      border-color var(--fast),
      background-color var(--fast);
  }
  @media (hover: hover) {
    .qname input:hover {
      border-color: var(--line-strong);
    }
  }
  .qname input:focus-visible,
  .qname input:focus {
    border-color: var(--accent);
    background: var(--raised);
  }
  .pencil {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    display: grid;
    color: var(--muted);
    pointer-events: none;
  }
  .byhand {
    margin: calc(-1 * var(--space-1)) var(--space-2) var(--space-2);
    font-size: 13px;
    line-height: 18px;
    color: var(--muted);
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
  .boundaries {
    display: flex;
    flex-direction: column;
    align-self: stretch;
    gap: var(--space-1);
    margin-top: calc(-1 * var(--space-1));
    padding-left: var(--space-2);
    border-left: 1px solid var(--line);
  }
  .steps {
    align-self: stretch;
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
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-half);
    padding: 0 var(--space-2) var(--space-2);
  }
  .act {
    gap: 6px;
    min-height: 36px;
    padding: 0 10px;
    box-shadow: none;
    font-size: 13px;
  }
  .act kbd {
    margin-left: 2px;
  }
  .act.on {
    background: var(--sunken);
    border-color: var(--ink-2);
    box-shadow: var(--inset);
  }
  @media (hover: hover) {
    .act:hover:not(:disabled) {
      box-shadow: none;
      transform: none;
    }
    .act.on:hover {
      background: var(--sunken);
      box-shadow: var(--inset);
    }
  }
  .tertiary {
    min-height: 36px;
    margin-left: auto;
    padding: 0 var(--space-1);
    border: 0;
    background: transparent;
    box-shadow: none;
    color: var(--muted);
    font: 500 13px/1 var(--font-ui);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
  }
  @media (hover: hover) {
    .tertiary:hover:not(:disabled) {
      color: var(--ink);
      background: transparent;
      box-shadow: none;
      transform: none;
    }
  }
  @media (hover: none) and (pointer: coarse) {
    kbd {
      display: none;
    }
  }
</style>
