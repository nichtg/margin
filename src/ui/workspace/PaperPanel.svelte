<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { QuestionEdit, QuestionId, WorksheetOptions } from '../../engine';
  import type { Edge, StepDirection } from '../../engine/boundaries';
  import { LOOKS_RIGHT, STATUS_WORDS, type Row } from '../../workspace';
  import { rejectedReason } from '../editor/editor';
  import QuestionPanel from '../editor/QuestionPanel.svelte';
  import Icon from '../Icon.svelte';
  import SettingsGroup from './SettingsGroup.svelte';

  interface Props {
    row: Row;
    options: WorksheetOptions;
    worksheets: number;
    rebuilding: number;
    onoptions: (options: WorksheetOptions) => void;
    ruleSet: Snippet;
    moving: boolean;
    onmove: () => void;
    downloadNote: string | null;
    question: QuestionId | null;
    onselect: (question: QuestionId | null) => void;
    onedit: (question: QuestionId, change: QuestionEdit) => void;
    onrename?: (question: QuestionId, name: string) => void;
    canStep: (edge: Edge, direction: StepDirection) => boolean;
    onstep: (edge: Edge, direction: StepDirection) => void;
    onundo?: () => void;
    onlooksright: () => void;
  }

  let { row, options, worksheets, rebuilding, onoptions, ruleSet, moving, onmove, downloadNote, question, onselect, onedit, onrename, canStep, onstep, onundo, onlooksright }: Props = $props();

  const plan = $derived(row.item?.plan ?? null);
  const selected = $derived(plan?.layout ? (plan.questions.find((q) => q.id === question) ?? null) : null);
</script>

{#if plan && selected}
  <aside class="inspector" aria-label="Selected question">
    <QuestionPanel
      {plan}
      question={selected}
      rebuilding={row.rebuilding}
      {moving}
      {onmove}
      {canStep}
      {onstep}
      onsubparts={(subPartSplits) => onedit(selected.id, { subPartSplits })}
      ondiscard={(discarded) => onedit(selected.id, { discarded })}
      onback={() => onselect(null)}
      onrename={(name) => onrename?.(selected.id, name)}
      {onundo}
    />
    {@render looksRight()}
    {#if downloadNote}
      <p class="sr-only" id="download-why">{downloadNote}</p>
    {/if}
  </aside>
{:else}
  <aside class="inspector" aria-label="Paper">
    <div class="band">
      <h2 class="band-title">{row.name}</h2>
    </div>
    <div class="group">
      <p class="note">{row.note}</p>
      {@render looksRight()}
      {#if downloadNote}
        <p class="muted" id="download-why">{downloadNote}</p>
      {/if}
      {#each plan?.warnings ?? [] as warning, i (i)}
        <p class="callout">{warning.message}</p>
      {/each}
      {#if plan?.rejectedCandidates.length}
        <details>
          <summary>{plan.rejectedCandidates.length} label {plan.rejectedCandidates.length === 1 ? 'match' : 'matches'} not taken as questions</summary>
          <ul>
            {#each plan.rejectedCandidates as c, i (i)}
              <li>Page {c.page}: “{c.lineText}”, {rejectedReason(c.reason)}</li>
            {/each}
          </ul>
        </details>
      {/if}
    </div>
    <SettingsGroup {options} {worksheets} {rebuilding} onchange={onoptions} {ruleSet} />
    {#if plan?.layout && plan.status !== 'ok' && row.status !== 'cant-open'}
      <p class="hint-select"><Icon name="plus" size={16} />With Mark questions on, click where each question starts. Each one runs to the next.</p>
    {/if}
    {#if plan?.layout && row.item?.worksheetPdf}
      <p class="hint-select"><Icon name="pointer" size={16} />Select a question on the source PDF to see its sub-parts and warnings.</p>
    {/if}
  </aside>
{/if}

{#snippet looksRight()}
  {#if row.status === 'unconfirmed'}
    <div class="check" role="group" aria-labelledby="looks-right-status">
      <p><span class="dot warn" aria-hidden="true"></span><strong id="looks-right-status">{STATUS_WORDS['needs-check'].label}</strong></p>
      <p class="muted">{LOOKS_RIGHT.hint}</p>
      <button type="button" disabled={row.rebuilding} onclick={onlooksright}>{LOOKS_RIGHT.label}</button>
    </div>
  {/if}
{/snippet}

<style>
  .inspector {
    background: var(--surface);
    border-left: 1px solid var(--line);
    overflow: auto;
  }
  .band {
    display: flex;
    align-items: center;
    height: 52px;
    padding: 0 var(--space-2);
    border-bottom: 1px solid var(--line);
    margin-bottom: var(--space-2);
  }
  .band-title {
    margin: 0;
    font: 500 18px/1.2 var(--font-display);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .group {
    padding: 0 var(--space-2) var(--space-2);
    display: flex;
    flex-direction: column;
    gap: 12px;
    font-size: 14px;
  }
  .group p {
    margin: 0;
  }
  .note {
    font-weight: 500;
  }
  .muted {
    color: var(--muted);
  }
  .callout {
    padding: 12px;
    background: var(--warn-soft);
    color: var(--warn-ink);
    border-radius: var(--radius-sm);
    font-size: 13px;
    line-height: 20px;
  }
  .check {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-1);
    margin: 0 var(--space-2) var(--space-2);
    padding: 12px;
    background: var(--warn-soft);
    border-radius: var(--radius-sm);
    font-size: 13px;
    line-height: 20px;
  }
  .group .check {
    margin: 0;
  }
  .check p {
    margin: 0;
  }
  .check strong {
    color: var(--warn-ink);
    font-weight: 600;
  }
  .hint-select {
    display: flex;
    gap: var(--space-1);
    margin: var(--space-1) var(--space-2) var(--space-2);
    padding: 12px;
    background: var(--sunken);
    border-radius: var(--radius-sm);
    font-size: 13px;
    line-height: 19px;
    color: var(--muted);
  }
  .hint-select :global(.icon) {
    flex: none;
    margin-top: 1px;
  }
  details ul {
    margin: var(--space-1) 0 0;
    padding-left: var(--space-2);
    color: var(--ink-2);
  }
</style>
