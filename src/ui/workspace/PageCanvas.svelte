<script lang="ts">
  import { Tooltip } from 'bits-ui';
  import type { Edge } from '../../engine/boundaries';
  import type { PagePosition, QuestionId, RejectedCandidate } from '../../engine/types';
  import type { FailureAction, Row, View } from '../../workspace';
  import EditorCanvas from '../editor/EditorCanvas.svelte';
  import { MARK_TOOL, MAX_ZOOM, MIN_ZOOM, statusLine, TOOLS, zoomStep, type Tool } from '../editor/editor';
  import ToolButton from '../editor/ToolButton.svelte';
  import Icon from '../Icon.svelte';
  import FailureCard from './FailureCard.svelte';
  import PdfPages from './PdfPages.svelte';
  import SourcePages from './SourcePages.svelte';

  interface Props {
    row: Row;
    view: View;
    // The selected question, by id.
    question: QuestionId | null;
    // The rule set the batch was built with, and how many of its papers are ready: for the failure card.
    ruleSetName: string;
    readyCount: number;
    onview: (view: View) => void;
    onselect: (question: QuestionId | null) => void;
    ondownload: () => void;
    // The failure card's next steps; one left out is not offered.
    onfailure: Partial<Record<FailureAction, () => void>>;
    // The Move and Split tools' edits; a move returns false when it is refused.
    onmove?: (id: QuestionId, edge: Edge, to: PagePosition) => boolean;
    onsplit?: (id: QuestionId, at: PagePosition) => void;
    // The Mark questions tool's edits, on papers where Margin found no questions.
    onmark?: (at: PagePosition) => void;
    onmarkpart?: (id: QuestionId, at: PagePosition) => void;
    onpromote?: (candidate: RejectedCandidate) => void;
  }

  let { row, view, question, ruleSetName, readyCount, onview, onselect, ondownload, onfailure, onmove, onsplit, onmark, onmarkpart, onpromote }: Props = $props();

  const plan = $derived(row.item?.plan ?? null);
  const worksheet = $derived(row.item?.worksheetPdf ?? null);
  // Every paper Margin could open has a layout, so its questions can be edited or marked by hand.
  const canEdit = $derived(!!plan?.layout && row.status !== 'cant-open');
  // Where Margin found no questions, the student marks them by hand.
  const markable = $derived(canEdit && plan?.status !== 'ok');
  const tools = $derived(markable ? [...TOOLS, MARK_TOOL] : TOOLS);
  // A paper to check has readable pages, where its questions get marked by hand.
  const toCheck = $derived(row.status === 'to-check');
  const failed = $derived(row.status === 'to-check' || row.status === 'cant-open');
  const selected = $derived(plan?.questions.find((q) => q.id === question) ?? null);
  const editing = $derived(view === 'source' && canEdit);
  // "Mark questions" on the failure card starts marking on the Source PDF.
  const actions = $derived(markable ? { ...onfailure, mark: () => pick('mark') } : onfailure);

  // Mark questions is only a tool where Margin found no questions.
  $effect(() => {
    if (!markable && tool === 'mark') tool = 'select';
  });

  let tool = $state<Tool>('select');
  let zoom = $state(100);
  // The page across the middle of the canvas, and how many pages it shows.
  let pageInView = $state(1);
  let pagesShown = $state(0);
  let canvas = $state<HTMLElement>();

  // Picking a tool shows the Source PDF, where questions are edited.
  function pick(next: Tool) {
    tool = next;
    if (view !== 'source') onview('source');
  }

  function track() {
    if (!canvas) return;
    const box = canvas.getBoundingClientRect();
    const middle = Math.max(box.top, 0) + Math.min(box.height, innerHeight) / 2;
    let n = 1;
    canvas.querySelectorAll('[data-page]').forEach((page, i) => {
      if (page.getBoundingClientRect().top <= middle) n = i + 1;
    });
    pageInView = n;
  }

  function shown(count: number) {
    pagesShown = count;
    track();
  }

  // Editor shortcuts, ignored while typing, in a dialog or menu, or with a modifier key.
  function onkey(e: KeyboardEvent) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !canEdit) return;
    const target = e.target instanceof Element ? e.target : null;
    if (target?.closest('input, textarea, select, [contenteditable], [role="dialog"], [role="alertdialog"], [role="menu"]')) return;
    if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
    const key = e.key.toLowerCase();
    const hit = tools.find((t) => t.key.toLowerCase() === key);
    if (hit) pick(hit.tool);
    else if (key === '-') zoom = zoomStep(zoom, -1);
    else if (key === '+' || key === '=') zoom = zoomStep(zoom, 1);
    else if (key === 'escape' && question !== null) onselect(null);
    else return;
    e.preventDefault();
  }

  // A click on the canvas outside every question and its handles clears the selection.
  function clear(e: MouseEvent) {
    if (question !== null && e.target instanceof Element && !e.target.closest('.q, [data-keep-selection]')) onselect(null);
  }
</script>

<svelte:window onkeydown={onkey} onscroll={track} />

<section class="editor" aria-label="Editor">
  <Tooltip.Provider delayDuration={400}>
    <div class="tools" role="toolbar" aria-label="Editor tools">
      <div class="seg" role="group" aria-label="Show">
        <button type="button" class:on={view === 'worksheet'} aria-pressed={view === 'worksheet'} disabled={!worksheet} onclick={() => onview('worksheet')}>
          Worksheet
        </button>
        <button type="button" class:on={view === 'source'} aria-pressed={view === 'source'} disabled={!canEdit && !toCheck} onclick={() => onview('source')}>
          Source PDF
        </button>
      </div>
      <span class="divider edit-only"></span>
      <div class="toolset edit-only">
        {#each TOOLS as t (t.tool)}
          <ToolButton label={t.label} keys={t.key} pressed={editing && tool === t.tool} disabled={!canEdit} onclick={() => pick(t.tool)}>
            <Icon name={t.icon} size={18} />
          </ToolButton>
        {/each}
        {#if markable}
          <button type="button" class="mark" class:on={editing && tool === 'mark'} aria-pressed={editing && tool === 'mark'} aria-keyshortcuts={MARK_TOOL.key} onclick={() => pick('mark')}>
            <Icon name={MARK_TOOL.icon} size={18} />{MARK_TOOL.label}
          </button>
        {/if}
      </div>
      <div class="grow"></div>
      <div class="zoomer edit-only">
        <ToolButton label="Zoom out" keys="-" disabled={failed || zoom <= MIN_ZOOM} onclick={() => (zoom = zoomStep(zoom, -1))}>
          <Icon name="minus" size={18} />
        </ToolButton>
        <span class="zoom">{zoom}%</span>
        <ToolButton label="Zoom in" keys="+" disabled={failed || zoom >= MAX_ZOOM} onclick={() => (zoom = zoomStep(zoom, 1))}>
          <Icon name="plus" size={18} />
        </ToolButton>
      </div>
      <span class="divider edit-only"></span>
      <button type="button" class="dl" disabled={!worksheet || row.rebuilding} onclick={ondownload}>
        <Icon name="download" size={18} /><span>This worksheet</span>
      </button>
    </div>
  </Tooltip.Provider>

  <!-- Focusable, so the pages can be scrolled from the keyboard; Escape also clears the selection. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <div class="canvas" tabindex="0" role="region" aria-label="Pages" bind:this={canvas} onscroll={track} onclick={clear}>
    {#if view === 'source' && plan && canEdit}
      <div class:dim={row.rebuilding}>
        <EditorCanvas source={row.source} {plan} selected={question} onselect={(id) => onselect(id)} {zoom} onpages={shown} {tool} {onmove} {onsplit} {onmark} {onmarkpart} {onpromote} />
      </div>
    {:else if view === 'source' && toCheck}
      {#key row.source}
        <SourcePages source={row.source} {zoom} onpages={shown} />
      {/key}
    {:else if failed}
      <FailureCard {row} {ruleSetName} {readyCount} on={actions} />
    {:else if worksheet}
      {#key worksheet}
        <div class:dim={row.rebuilding}>
          <PdfPages pdf={worksheet} name={row.name} {zoom} onpages={shown} />
        </div>
      {/key}
    {:else}
      <p class="waiting">{row.note}</p>
    {/if}
  </div>

  <div class="status" role="status">
    {#if row.rebuilding}
      <span>Rebuilding the worksheet…</span>
    {:else if plan && canEdit && (!failed || view === 'source') && pagesShown}
      <span>{statusLine(plan, selected, pageInView, pagesShown)} · {zoom}%</span>
    {:else}
      <span>{row.note}</span>
    {/if}
    {#if row.status !== 'cant-open'}<span class="phone-only">Open Margin on a tablet or computer to use the editor.</span>{/if}
  </div>
</section>

<style>
  .editor {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: var(--sunken);
  }
  .tools {
    display: flex;
    align-items: center;
    gap: var(--space-half);
    height: 52px;
    padding: 0 12px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    flex: none;
    min-width: 0;
    overflow: hidden;
  }
  .seg {
    display: flex;
    padding: 3px;
    background: var(--sunken);
    border-radius: var(--radius-sm);
  }
  .seg button {
    min-height: 30px;
    border: 0;
    padding: 0 12px;
    background: transparent;
    box-shadow: none;
    color: var(--muted);
    font-size: 13px;
    border-radius: var(--radius-xs);
  }
  .seg button.on {
    background: var(--accent);
    color: var(--accent-ink);
    box-shadow: var(--e1);
  }
  /* Inset, so the ring stays inside its own segment. */
  .seg button:focus-visible {
    outline-offset: -2px;
  }
  .seg button:disabled {
    background: transparent;
  }
  @media (hover: hover) {
    .seg button:hover:not(:disabled, .on) {
      color: var(--ink);
      background: var(--line);
      box-shadow: none;
      transform: none;
    }
    .seg button.on:hover {
      background: var(--accent);
      color: var(--accent-ink);
    }
  }
  .grow {
    flex: 1;
  }
  .divider {
    flex: none;
    width: 1px;
    height: 20px;
    margin: 0 var(--space-1);
    background: var(--line);
  }
  .toolset,
  .zoomer {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .zoom {
    width: 44px;
    text-align: center;
    font-size: 13px;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .dl {
    min-height: 36px;
  }
  .mark {
    flex: none;
    min-height: 36px;
    margin-left: var(--space-half);
    padding: 0 12px 0 var(--space-1);
    font-size: 13px;
  }
  .mark.on {
    background: var(--accent);
    color: var(--accent-ink);
    border-color: var(--accent);
  }
  .canvas {
    flex: 1;
    overflow: auto;
    padding: var(--space-4);
  }
  /* Greyed rather than faded, so nothing drops below text contrast while it rebuilds. */
  .dim {
    filter: grayscale(1) brightness(0.92);
    transition: filter var(--base);
  }
  .waiting {
    margin: 0;
    text-align: center;
    color: var(--muted);
  }
  .status {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    height: 32px;
    padding: 0 var(--space-2);
    white-space: nowrap;
    overflow: hidden;
    font-size: 12px;
    color: var(--muted);
    border-top: 1px solid var(--line);
    background: var(--surface);
    flex: none;
  }
  @media (max-width: 75rem) {
    .canvas {
      padding: var(--space-3);
    }
  }
  .phone-only {
    display: none;
  }
  /* Phones get a read-only preview that flows at full height: the page scrolls, not a box inside it. */
  @media (max-width: 40rem) {
    .editor {
      flex: none;
    }
    .seg,
    .edit-only {
      display: none;
    }
    .tools {
      height: 60px;
    }
    .seg button,
    .dl {
      min-height: 44px;
    }
    .canvas {
      overflow: visible;
      padding: var(--space-2);
    }
    .status {
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-half);
      height: auto;
      padding: 12px var(--space-2);
      white-space: normal;
    }
    .phone-only {
      display: block;
      color: var(--ink);
    }
  }
</style>
