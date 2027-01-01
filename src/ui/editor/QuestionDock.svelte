<script lang="ts">
  import { Toolbar } from 'bits-ui';
  import { untrack } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import type { Plan, PlannedQuestion, QuestionId } from '../../engine/types';
  import { LOOKS_RIGHT, plural, STATUS_WORDS } from '../../workspace';
  import { MEDIA } from '../breakpoints';
  import Icon from '../Icon.svelte';
  import EdgeSteps from './EdgeSteps.svelte';
  import QuestionMenu from './QuestionMenu.svelte';
  import { QUESTION_KEYS, subPartActions, type QuestionToolbar } from './editor';

  interface Props {
    plan: Plan;
    question: PlannedQuestion | null;
    rebuilding: boolean;
    toolbar: QuestionToolbar;
    onsubparts: (splits: Record<number, boolean>) => void;
    ondiscard: (discarded: boolean) => void;
    onselect: (question: QuestionId) => void;
    needsCheck?: boolean;
  }

  let { plan, question, rebuilding, toolbar, onsubparts, ondiscard, onselect, needsCheck = false }: Props = $props();

  const uid = $props.id();
  let listOpen = $state(untrack(() => new MediaQuery(MEDIA.notSmallScreen).current));

  const at = $derived(question ? plan.questions.findIndex((q) => q.id === question.id) : -1);
  const previous = $derived(plan.questions[at - 1] ?? null);
  const next = $derived(plan.questions[at + 1] ?? null);
  const subParts = $derived(question ? subPartActions(question) : null);
  const subPartCount = $derived(question?.subParts.length ? plural(question.subParts.length, 'sub-part', 'sub-parts') : 'No sub-parts');
</script>

{#if needsCheck || !toolbar.toolsHidden}
  <section class="qdock" aria-label="Question toolbar">
    {#if needsCheck}
      <div class="check">
        <p><span class="dot warn" aria-hidden="true"></span>{STATUS_WORDS['needs-check'].label}</p>
        <button type="button" disabled={rebuilding} onclick={toolbar.onlooksright}>{LOOKS_RIGHT.label}</button>
      </div>
    {/if}
    {#if !toolbar.toolsHidden}
      {#if !question}
        <p class="msg">Tap a question on the source PDF to change it.</p>
      {:else if question.discarded}
        <p class="msg"><span class="gone">{question.labelText}</span>&nbsp;· not a question</p>
        <div class="acts">
          <button type="button" class="act wide" disabled={rebuilding} onclick={() => ondiscard(false)}><Icon name="undo" size={16} /><span>Make it a question again</span></button>
          {@render undo()}
        </div>
      {:else}
        <div class="head">
          <button type="button" class="qpick" aria-expanded={listOpen} aria-controls="{uid}-list" onclick={() => (listOpen = !listOpen)}>
            <span class="qn">{question.labelText}</span>
            <span class="sub">{subPartCount}</span>
            <Icon name="chevron-down" size={18} />
          </button>
          <button type="button" class="icon-act" aria-label="Undo" disabled={!toolbar.onundo || rebuilding} onclick={() => toolbar.onundo?.()}><Icon name="undo" size={20} /></button>
          <QuestionMenu {rebuilding} {ondiscard} />
        </div>
        {#if listOpen}
          <div class="list" id="{uid}-list">
            {#if question.subParts.length}
              <ul aria-label="Sub-parts">
                {#each question.subParts as subPart, k (k)}
                  {@const shares = k > 0 && !subPart.split}
                  <li class:joined={shares}>
                    <span class="pl">{subPart.label}</span>
                    <span class="nm">{shares ? 'Shares working space with the one before' : 'Own working space'}</span>
                    <span class="pg">p. {subPart.page}</span>
                  </li>
                {/each}
              </ul>
            {:else}
              <p class="help">This question has no sub-parts.</p>
            {/if}
            <div class="nav">
              <button type="button" disabled={!previous} onclick={() => previous && onselect(previous.id)}><Icon name="arrow-up" size={18} /><span>Previous question</span></button>
              <button type="button" disabled={!next} onclick={() => next && onselect(next.id)}><Icon name="arrow-down" size={18} /><span>Next question</span></button>
            </div>
          </div>
        {/if}
        {#if toolbar.moving}
          <div class="panel">
            <EdgeSteps name={question.labelText} disabled={rebuilding} canStep={toolbar.canStep} onstep={toolbar.onstep} />
            <div class="foot"><button type="button" class="btn" onclick={toolbar.onmove}>Done</button></div>
          </div>
        {/if}
        <Toolbar.Root aria-label="Question tools">
          {#snippet child({ props: bar })}
            <div {...bar} class="seg">
              <Toolbar.Button>
                {#snippet child({ props })}
                  <button {...props} type="button" class="act" class:on={toolbar.moving} aria-pressed={toolbar.moving} aria-keyshortcuts={QUESTION_KEYS.move} onclick={toolbar.onmove}>
                    <Icon name="move-v" size={18} /><span>Move</span><kbd aria-hidden="true">{QUESTION_KEYS.move}</kbd>
                  </button>
                {/snippet}
              </Toolbar.Button>
              <Toolbar.Button disabled={!subParts?.canSplit || rebuilding}>
                {#snippet child({ props })}
                  <button {...props} type="button" class="act" aria-keyshortcuts={QUESTION_KEYS.split} onclick={() => subParts && onsubparts(subParts.splitAll)}>
                    <Icon name="scissors" size={18} /><span>Split</span><kbd aria-hidden="true">{QUESTION_KEYS.split}</kbd>
                  </button>
                {/snippet}
              </Toolbar.Button>
              <Toolbar.Button disabled={!subParts?.canMerge || rebuilding}>
                {#snippet child({ props })}
                  <button {...props} type="button" class="act" onclick={() => subParts && onsubparts(subParts.mergeAll)}><Icon name="merge" size={18} /><span>Merge</span></button>
                {/snippet}
              </Toolbar.Button>
            </div>
          {/snippet}
        </Toolbar.Root>
      {/if}
    {/if}
  </section>
{/if}

{#snippet undo()}
  <button type="button" class="act" disabled={!toolbar.onundo || rebuilding} onclick={() => toolbar.onundo?.()}><Icon name="undo" size={16} /><span>Undo</span></button>
{/snippet}

<style>
  .qdock {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px var(--space-1) calc(8px + env(safe-area-inset-bottom, 0px));
    background: var(--surface);
    border-top: 1px solid var(--line-strong);
  }
  .check {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-1);
    padding-left: var(--space-1);
  }
  .check p {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    color: var(--warn-ink);
  }
  .check button {
    min-height: 44px;
  }
  .msg {
    display: flex;
    align-items: center;
    min-height: 44px;
    margin: 0;
    padding: 0 var(--space-1);
    font-size: 14px;
    color: var(--ink-2);
  }
  .gone {
    font: 600 18px/1.1 var(--font-display);
    text-decoration: line-through;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }
  .qpick {
    flex: 1;
    min-width: 0;
    min-height: 44px;
    justify-content: flex-start;
    gap: var(--space-1);
    padding: 0 var(--space-1);
    border: 0;
    background: transparent;
    box-shadow: none;
    white-space: nowrap;
  }
  .qn {
    overflow: hidden;
    text-overflow: ellipsis;
    font: 600 18px/1.1 var(--font-display);
  }
  .sub {
    font-size: 13px;
    color: var(--muted);
  }
  .qpick :global(.icon) {
    flex: none;
    color: var(--muted);
    transition: transform var(--base);
  }
  .qpick[aria-expanded='true'] :global(.icon) {
    transform: rotate(180deg);
  }
  .icon-act,
  .head :global(.q-more) {
    display: grid;
    place-items: center;
    flex: none;
    width: 44px;
    height: 44px;
    min-height: 0;
    padding: 0;
    border: 0;
    background: transparent;
    box-shadow: none;
  }
  .icon-act:disabled,
  .seg .act:disabled {
    background: transparent;
  }
  @media (hover: hover) {
    .qpick:hover,
    .icon-act:hover:not(:disabled) {
      background: var(--sunken);
      box-shadow: none;
      transform: none;
    }
  }
  .list {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    padding: 0 12px;
    border-radius: var(--radius-sm);
    background: var(--sunken);
    font-size: 14px;
  }
  li.joined {
    margin-top: -4px;
    border-top: 1px dotted var(--line-strong);
    border-top-left-radius: 0;
    border-top-right-radius: 0;
  }
  .pl {
    flex: none;
    width: 22px;
    font-family: var(--font-display);
    font-style: italic;
    color: var(--ink-2);
  }
  .nm {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--ink-2);
  }
  .pg {
    margin-left: auto;
    font-size: 12.5px;
    color: var(--muted);
    white-space: nowrap;
  }
  .help {
    margin: 0;
    font-size: 13px;
    color: var(--muted);
  }
  .nav {
    display: flex;
    gap: 6px;
  }
  .nav button {
    flex: 1;
    min-height: 44px;
    gap: 6px;
    box-shadow: none;
  }
  .panel {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: 10px 12px;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-sm);
    background: var(--paper);
  }
  .foot {
    display: flex;
    justify-content: flex-end;
  }
  .foot .btn {
    min-height: 44px;
  }
  .acts {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
  }
  .act {
    flex-direction: column;
    gap: 3px;
    min-height: 54px;
    padding: 4px 2px;
    box-shadow: none;
    font-size: 13px;
  }
  .act.wide {
    grid-column: span 3;
    flex-direction: row;
    gap: var(--space-1);
    font-size: 14px;
  }
  .seg {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 3px;
    padding: 3px;
    border-radius: var(--radius-sm);
    background: var(--sunken);
  }
  .seg .act {
    position: relative;
    border: 0;
    border-radius: var(--radius-xs);
    background: transparent;
  }
  .seg .act.on {
    background: var(--paper);
    box-shadow: var(--pressed-tool);
  }
  .seg kbd {
    position: absolute;
    top: 5px;
    right: 5px;
    min-width: 16px;
    padding: 0 3px;
    font-size: 10px;
    line-height: 14px;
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
  @media (width >= 37.5rem) {
    .acts .act {
      flex-direction: row;
      gap: var(--space-1);
      min-height: 48px;
      font-size: 14px;
    }
  }
  @media (hover: none) and (pointer: coarse) {
    kbd {
      display: none;
    }
  }
</style>
