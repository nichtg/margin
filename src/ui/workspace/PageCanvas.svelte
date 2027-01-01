<script lang="ts">
  import { Toolbar, Tooltip } from 'bits-ui';
  import { tick } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import type { BoundaryMove } from '../../engine/boundaries';
  import type { PagePosition, Plan, QuestionId, RejectedCandidate } from '../../engine/types';
  import { MARK_DONE, NO_WORKSHEET_YET, type EdgeChange, type EdgeNudge, type FailureAction, type MarkPreview, type PlacedEdge, type Row, type View } from '../../workspace';
  import EditorCanvas from '../editor/EditorCanvas.svelte';
  import { isShortcut, MARK_TOOL, statusLine, zoomByKey, type Tool } from '../editor/editor';
  import { keepTabStop } from '../editor/tabStop';
  import ZoomControl from '../editor/ZoomControl.svelte';
  import { MEDIA } from '../breakpoints';
  import Icon from '../Icon.svelte';
  import FailureCard from './FailureCard.svelte';
  import PdfPages from './PdfPages.svelte';
  import SourcePages from './SourcePages.svelte';

  interface Props {
    row: Row;
    currentPlan: Plan | null;
    view: View;
    question: QuestionId | null;
    keepSelection?: boolean;
    ruleSetName: string;
    readyCount: number;
    onview: (view: View) => void;
    onselect: (question: QuestionId | null) => void;
    ondownload: () => void;
    onfailure: Partial<Record<FailureAction, () => void>>;
    tool?: Tool;
    placedEdges?: readonly PlacedEdge[];
    onmove?: (move: BoundaryMove) => boolean;
    onnudge?: (nudge: EdgeNudge) => void;
    previewMove?: (move: BoundaryMove) => EdgeChange | null;
    onmark?: (at: PagePosition) => void;
    previewMark?: (at: PagePosition) => MarkPreview | null;
    onpromote?: (candidate: RejectedCandidate) => void;
    joinNotice?: string | null;
  }

  let { row, currentPlan, view, question, keepSelection = false, ruleSetName, readyCount, onview, onselect, ondownload, onfailure, tool = $bindable('select'), placedEdges, onmove, onnudge, previewMove, onmark, previewMark, onpromote, joinNotice = null }: Props = $props();

  const worksheet = $derived(row.item?.worksheetPdf ?? null);
  const canEdit = $derived(currentPlan !== null);
  const markable = $derived(canEdit && currentPlan?.status !== 'ok');
  const toCheck = $derived(row.status === 'needs-check');
  const failed = $derived(row.status === 'needs-check' || row.status === 'cant-open');
  const selected = $derived(currentPlan?.questions.find((q) => q.id === question) ?? null);
  const editing = $derived(view === 'source' && canEdit);
  const onWorksheet = $derived(view === 'worksheet' && !!worksheet);
  const marking = $derived(editing && tool === 'mark');
  const actions = $derived(markable ? { ...onfailure, mark: () => pick('mark') } : onfailure);

  $effect(() => {
    if ((!canEdit && tool === 'mark') || (tool === 'move' && question === null)) tool = 'select';
  });

  let zoom = $state(100);
  let pageInView = $state(1);
  let pagesShown = $state(0);
  let canvas = $state<HTMLElement>();
  let toolbar = $state<HTMLElement | null>(null);
  const phone = new MediaQuery(MEDIA.phone);
  const narrow = new MediaQuery(MEDIA.narrowEditor);

  $effect(() => {
    void [worksheet, canEdit, toCheck, markable, failed, zoom, row.rebuilding, phone.current, narrow.current];
    void tick().then(() => keepTabStop(toolbar));
  });

  function toggleMark() {
    if (tool === MARK_TOOL.tool) tool = 'select';
    else pick(MARK_TOOL.tool);
  }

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

  function stepBack(): boolean {
    if (question !== null) {
      if (keepSelection) return false;
      onselect(null);
      return true;
    }
    if (tool !== MARK_TOOL.tool) return false;
    tool = 'select';
    return true;
  }

  function onkey(e: KeyboardEvent) {
    if (!canEdit || !toolbar?.checkVisibility() || !isShortcut(e)) return;
    const key = e.key.toLowerCase();
    const zoomed = zoomByKey(key, zoom);
    if (zoomed !== null) zoom = zoomed;
    else if (key === MARK_TOOL.key.toLowerCase()) toggleMark();
    else if (key !== 'escape' || !stepBack()) return;
    e.preventDefault();
  }

  function clear(e: MouseEvent) {
    if (!keepSelection && question !== null && e.target instanceof Element && !e.target.closest('.q, [data-keep-selection]')) onselect(null);
  }
</script>

<svelte:window onkeydown={onkey} onscroll={track} />

<section class="editor" aria-label="Question editor">
  <Tooltip.Provider delayDuration={400}>
    <Toolbar.Root aria-label="Question editor tools" bind:ref={toolbar}>
      {#snippet child({ props: bar })}
        <div {...bar} class="tools">
          <div class="view-switch" role="group" aria-label="Show">
              <Toolbar.Button disabled={!worksheet}>
                {#snippet child({ props })}
                  <button
                    {...props}
                    aria-pressed={onWorksheet}
                    title={!worksheet && markable ? NO_WORKSHEET_YET : undefined}
                    onclick={() => onview('worksheet')}>Worksheet</button
                  >
                {/snippet}
              </Toolbar.Button>
              <Toolbar.Button disabled={!canEdit && !toCheck}>
                {#snippet child({ props })}
                  <button {...props} aria-pressed={view === 'source'} onclick={() => onview('source')}>Source PDF</button>
                {/snippet}
              </Toolbar.Button>
            </div>
          {#if !phone.current}
            {#if canEdit}
              <span class="divider edit-only"></span>
              <div class="toolset edit-only">
                <Toolbar.Button>
                  {#snippet child({ props })}
                    <button
                      {...props}
                      class="mark"
                      class:btn={marking}
                      class:small={marking}
                      aria-label={marking ? MARK_DONE.name : undefined}
                      aria-keyshortcuts={MARK_TOOL.key}
                      onclick={toggleMark}
                    >
                      <Icon name={marking ? 'check' : MARK_TOOL.icon} size={18} />{marking ? MARK_DONE.label : MARK_TOOL.label}
                    </button>
                  {/snippet}
                </Toolbar.Button>
              </div>
            {/if}
          {/if}
          <div class="grow"></div>
          {#if !narrow.current}
            <ZoomControl bind:zoom disabled={failed} />
            <span class="divider edit-only"></span>
          {/if}
          <Toolbar.Button disabled={!worksheet || row.rebuilding}>
            {#snippet child({ props })}
              <button {...props} class="dl" onclick={ondownload}><Icon name="download" size={18} /><span>This worksheet</span></button>
            {/snippet}
          </Toolbar.Button>
        </div>
      {/snippet}
    </Toolbar.Root>
  </Tooltip.Provider>

  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <div class="page-scroller canvas" tabindex="0" role="region" aria-label="Pages" bind:this={canvas} onscroll={track} onclick={clear}>
    {#if view === 'source' && currentPlan}
      <div class:dim={row.rebuilding}>
        <EditorCanvas source={row.source} plan={currentPlan} selected={question} onselect={(id) => onselect(id)} {zoom} onpages={shown} {tool} {placedEdges} {onmove} {onnudge} {previewMove} {onmark} {previewMark} {onpromote} {joinNotice} />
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

  <div class="status-bar" role="status">
    {#if row.rebuilding}
      <span>Rebuilding the worksheet…</span>
    {:else if currentPlan && (!failed || view === 'source') && pagesShown}
      <span>{statusLine(currentPlan, selected, pageInView, pagesShown)} · {zoom}%</span>
    {:else}
      <span>{row.note}</span>
    {/if}
    {#if markable}<span class="phone-only">Open Margin on a tablet or computer to mark questions by hand.</span>{/if}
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
  .toolset {
    display: flex;
    align-items: center;
    gap: 2px;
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
    transition: transform var(--fast) var(--ease-out);
  }
  .mark.btn {
    padding: 0 14px 0 var(--space-1);
  }
  .dim {
    filter: grayscale(1) brightness(0.92);
    transition: filter var(--base);
  }
  .waiting {
    margin: 0;
    text-align: center;
    color: var(--muted);
  }
  .phone-only {
    display: none;
  }
  @media (max-width: 56.25rem) {
    .editor {
      flex: none;
    }
    .canvas {
      overflow: visible;
    }
  }
  @media (max-width: 40rem) {
    .edit-only {
      display: none;
    }
    .tools {
      height: 60px;
    }
    .view-switch button,
    .dl {
      min-height: 44px;
    }
    .phone-only {
      display: block;
      color: var(--ink);
    }
  }
</style>
