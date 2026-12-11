<script lang="ts">
  import { tick } from 'svelte';
  import type { BatchSource } from '../../batch';
  import type { Edge } from '../../engine/boundaries';
  import type { EditorEdits, PagePosition, Plan, QuestionId, RejectedCandidate } from '../../engine/types';
  import SourcePages from '../workspace/SourcePages.svelte';
  import { edgeSidesWhileMoving, editorOverlays, markEdge, markPoint, markTarget, nudge, positionText, questionEdges, type EdgeHandle, type EdgeSide, type MovingEdge, type Tool } from './editor';

  interface Props {
    source: BatchSource;
    plan: Plan;
    edits?: EditorEdits;
    selected: QuestionId | null;
    onselect: (id: QuestionId) => void;
    zoom: number;
    onpages?: (count: number) => void;
    tool?: Tool;
    onmove?: (id: QuestionId, edge: Edge, to: PagePosition) => boolean;
    onmark?: (at: PagePosition) => void;
    onmarkpart?: (id: QuestionId, at: PagePosition) => void;
    onpromote?: (candidate: RejectedCandidate) => void;
    follow?: Edge | null;
    joinNotice?: string | null;
  }

  let { source, plan, edits = {}, selected, onselect, zoom, onpages, tool = 'select', onmove, onmark, onmarkpart, onpromote, follow = null, joinNotice = null }: Props = $props();

  let host = $state<HTMLElement>();

  const showEdge = (edge: Edge) => host?.querySelector(`[data-edge="${edge}"]`)?.scrollIntoView({ block: 'center' });

  $effect(() => {
    void plan;
    const edge = follow;
    if (edge) void tick().then(() => showEdge(edge));
  });

  const question = $derived(plan.questions.find((q) => q.id === selected) ?? null);
  const handles = $derived(tool === 'move' && question ? questionEdges(plan, question) : []);

  let movingEdge = $state.raw<MovingEdge | null>(null);

  $effect(() => {
    void [plan, selected, tool];
    movingEdge = null;
  });

  let markAt = $state.raw<PagePosition | null>(null);
  const markLine = (heights: number[]) => markAt ?? markPoint(plan, heights);
  const markName = (at: PagePosition) => (markTarget(plan, selected, at) === 'sub-part' ? 'sub-part' : 'question');

  function mark(at: PagePosition) {
    markAt = at;
    if (markTarget(plan, selected, at) === 'sub-part' && selected) onmarkpart?.(selected, { page: at.page, top: at.top });
    else onmark?.({ page: at.page, top: at.top });
  }

  function markKeys(event: KeyboardEvent, at: PagePosition, heights: number[]) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      mark(at);
      return;
    }
    const by = step(event);
    if (!by) return;
    event.preventDefault();
    markAt = nudge(at, by, heights);
  }

  const shownAt = (h: EdgeHandle) => (movingEdge?.edge === h.edge ? movingEdge.at : h.at);

  const shownSides = (h: EdgeHandle) => (movingEdge?.edge === h.edge && question && edgeSidesWhileMoving(plan, edits, question, movingEdge)) || h.sides;

  const endHandle = $derived(handles.find((h) => h.edge === 'end'));

  const step = (e: KeyboardEvent) => (({ ArrowUp: -1, ArrowDown: 1 })[e.key] ?? 0) * (e.shiftKey ? 80 : 8);

  function positionUnder(event: MouseEvent, heights: number[]): PagePosition {
    const pages = (event.currentTarget as HTMLElement).closest('.pages')?.querySelectorAll<HTMLElement>('[data-page]') ?? [];
    let found: PagePosition = { page: 1, top: 0 };
    for (const [i, el] of [...pages].entries()) {
      const box = el.getBoundingClientRect();
      if (event.clientY < box.top) break;
      found = { page: i + 1, top: (Math.min(event.clientY - box.top, box.height) / box.height) * heights[i] };
    }
    return found;
  }

  let dragging: Edge | null = null;

  function startDrag(event: PointerEvent, edge: Edge) {
    if (event.pointerType === 'touch') return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    dragging = edge;
    event.preventDefault();
  }

  function moveDrag(event: PointerEvent, heights: number[]) {
    if (dragging) movingEdge = { edge: dragging, at: positionUnder(event, heights) };
  }

  function endDrag(edge: Edge) {
    dragging = null;
    if (movingEdge?.edge === edge) commit(edge, movingEdge.at);
  }

  function commit(edge: Edge, at: PagePosition) {
    if (!question || !onmove?.(question.id, edge, at)) movingEdge = null;
  }

  function nudgeHandle(event: KeyboardEvent, h: EdgeHandle, heights: number[]) {
    const by = step(event);
    if (!by) return;
    event.preventDefault();
    const at = nudge(shownAt(h), by, heights);
    movingEdge = { edge: h.edge, at };
    commit(h.edge, at);
  }

  function followPointer(event: PointerEvent, heights: number[]) {
    if (tool === 'mark') markAt = positionUnder(event, heights);
  }

  function pick(event: MouseEvent, id: QuestionId, heights: number[]) {
    if (tool === 'mark' && event.detail > 0) mark(positionUnder(event, heights));
    else onselect(id);
  }

  const percentThrough = (at: PagePosition, heights: number[]) => Math.round(((at.page - 1 + at.top / heights[at.page - 1]) / heights.length) * 100);

  const pct = (fraction: number) => `${fraction * 100}%`;
</script>

{#snippet regions(page: number, heights: number[])}
  {#if tool === 'mark'}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div
      class="pad"
      data-keep-selection
      onpointermove={(e) => followPointer(e, heights)}
      onclick={(e) => mark(positionUnder(e, heights))}
    ></div>
  {/if}
  {#each editorOverlays(plan, heights)[page - 1] ?? [] as box, b (b)}
    {#if box.kind === 'question'}
      <button
        type="button"
        class="q"
        class:sel={box.id === selected}
        class:discarded={box.discarded}
        style:top={pct(box.top)}
        style:height={box.discarded ? undefined : pct(box.bottom - box.top)}
        aria-label={box.discarded ? `${box.label}, not a question` : box.label}
        aria-pressed={box.id === selected}
        tabindex={box.first ? 0 : -1}
        onclick={(e) => pick(e, box.id, heights)}
        onpointermove={(e) => followPointer(e, heights)}
      >
        <span class="tag" aria-hidden="true">{box.label}</span>
        {#if box.discarded}<span class="why" aria-hidden="true">Not a question</span>{/if}
      </button>
    {:else if box.kind === 'sub-part'}
      <div class="part" class:merged={box.merged} style:top={pct(box.top)} style:height={pct(box.bottom - box.top)} aria-hidden="true">
        <span class="tag">{box.label}</span>
      </div>
    {:else if box.kind === 'left-out'}
      <div class="left-out" style:top={pct(box.top)} style:height={pct(box.bottom - box.top)}><span>{box.label}</span></div>
    {:else}
      <div class="skipped" style:top={pct(box.top)} title={box.label} aria-hidden="true"></div>
      {#if box.candidate && onpromote}
        {@const candidate = box.candidate}
        <button
          type="button"
          class="promote"
          data-keep-selection
          style:top={pct(box.top)}
          aria-label="Make this a question: {candidate.labelText}"
          title={box.label}
          onclick={() => onpromote(candidate)}
        >
          <span aria-hidden="true">+</span> Make this a question
        </button>
      {/if}
    {/if}
  {/each}
  {#each handles as h (h.edge)}
    {@const at = shownAt(h)}
    {#if at.page === page}
      <div
        class="line edge"
        data-keep-selection
        data-edge={h.edge}
        style:top={pct(at.top / heights[page - 1])}
        role="slider"
        tabindex="0"
        aria-label={h.label}
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentThrough(at, heights)}
        aria-valuetext={positionText(at, heights)}
        onpointerdown={(e) => startDrag(e, h.edge)}
        onpointermove={(e) => moveDrag(e, heights)}
        onpointerup={() => endDrag(h.edge)}
        onpointercancel={() => ((dragging = null), (movingEdge = null))}
        onkeydown={(e) => nudgeHandle(e, h, heights)}
      >
        {@render grip(shownSides(h))}
      </div>
    {/if}
  {/each}
  {#if joinNotice && endHandle && shownAt(endHandle).page === page}
    <p class="join-notice" aria-hidden="true" style:top={pct(shownAt(endHandle).top / heights[page - 1])}>{joinNotice}</p>
  {/if}
  {#if tool === 'mark' && heights.length}
    {@const at = markLine(heights)}
    {#if at.page === page}
      <div
        class="line cut"
        data-keep-selection
        style:top={pct(at.top / heights[page - 1])}
        role="slider"
        tabindex="0"
        aria-label="Where to mark a {markName(at)}"
        aria-keyshortcuts="Enter"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentThrough(at, heights)}
        aria-valuetext={positionText(at, heights)}
        onkeydown={(e) => markKeys(e, at, heights)}
        onpointermove={(e) => followPointer(e, heights)}
        onclick={() => mark(at)}
      >
        {@render grip(markEdge(plan, edits, selected, at))}
      </div>
    {/if}
  {/if}
{/snippet}

{#snippet grip(sides: EdgeSide[])}
  {#if sides.length}
    <span class="grip" aria-hidden="true"
      >{#each sides as side, k (side.text)}{#if k > 0}<span class="sep">·</span>{/if}<span class:other={!side.mine}>{side.text}</span>{/each}</span
    >
  {/if}
{/snippet}

<div class="host" bind:this={host}>
  <p class="sr-only" role="status">{joinNotice ?? ''}</p>
  {#key source}
    <SourcePages {source} {zoom} overlay={regions} {onpages} />
  {/key}
</div>

<style>
  .host {
    display: contents;
  }
  .q {
    position: absolute;
    left: 0;
    right: 0;
    display: block;
    min-height: 0;
    height: auto;
    margin: 0;
    padding: 0;
    border: 1.5px solid var(--control);
    border-radius: var(--radius-xs);
    background: var(--overlay-question);
    box-shadow: none;
    cursor: pointer;
    transition:
      border-color var(--fast),
      background-color var(--base) var(--ease-out);
  }
  @media (hover: hover) {
    .q:hover {
      border-color: var(--ink-2);
      background: var(--overlay-question);
      box-shadow: none;
      transform: none;
    }
    .q.sel:hover {
      background: color-mix(in srgb, var(--highlight) 35%, transparent);
    }
  }
  .q.sel {
    border: 2px solid var(--accent);
    background: color-mix(in srgb, var(--highlight) 35%, transparent);
    z-index: 1;
  }
  .q.discarded {
    height: 24px;
    margin-top: -1px;
    border-style: dashed;
    border-color: var(--line-strong);
    background: var(--overlay-muted);
  }
  .q.discarded.sel {
    border: 2px solid var(--accent);
  }
  .q:focus-visible {
    outline-offset: 1px;
    z-index: 2;
  }
  .tag {
    position: absolute;
    top: 0;
    left: 0;
    padding: 0 var(--space-half);
    font: 500 11px/16px var(--font-ui);
    color: var(--accent-ink);
    background: var(--accent);
    border-bottom-right-radius: var(--radius-xs);
    white-space: nowrap;
  }
  .q.discarded .tag {
    background: var(--ink-2);
    text-decoration: line-through;
  }
  .why {
    position: absolute;
    top: 0;
    right: var(--space-1);
    font: 500 11px/20px var(--font-ui);
    color: var(--ink-2);
    white-space: nowrap;
  }
  .part {
    position: absolute;
    left: 12px;
    right: 0;
    border-top: 1px solid var(--ok);
    pointer-events: none;
  }
  .part.merged {
    border-top-style: dashed;
  }
  .part .tag {
    left: auto;
    right: 0;
    background: var(--ok);
  }
  .line {
    position: absolute;
    left: 0;
    right: 0;
    height: 24px;
    margin-top: -12px;
    background: linear-gradient(var(--accent), var(--accent)) center / 100% 2px no-repeat;
    z-index: 3;
    touch-action: none;
  }
  .edge {
    cursor: ns-resize;
  }
  @media (pointer: coarse) {
    .edge {
      touch-action: auto;
      cursor: default;
    }
  }
  .cut {
    cursor: pointer;
  }
  .grip {
    position: absolute;
    right: 12px;
    top: 0;
    min-height: 0;
    height: 24px;
    margin: 0;
    padding: 0 var(--space-1);
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    color: var(--accent-ink);
    font: 500 12px/24px var(--font-ui);
    white-space: nowrap;
    box-shadow: var(--e1);
  }
  .grip .sep,
  .grip .other {
    opacity: 0.62;
  }
  .grip .sep {
    margin: 0 var(--space-half);
  }
  .join-notice {
    position: absolute;
    right: 12px;
    max-width: calc(100% - 24px);
    margin: 18px 0 0;
    padding: var(--space-half) 10px;
    border-radius: var(--radius-xs);
    background: var(--accent);
    color: var(--accent-ink);
    font: 500 13px/20px var(--font-ui);
    box-shadow: var(--e3);
    z-index: 4;
    pointer-events: none;
  }
  .pad {
    position: absolute;
    inset: 0;
    cursor: crosshair;
  }
  .promote {
    position: absolute;
    right: 8px;
    min-height: 0;
    height: 24px;
    margin: -12px 0 0;
    padding: 0 var(--space-1);
    border: 1px dashed var(--warn);
    border-radius: 999px;
    background: var(--paper);
    color: var(--warn-ink);
    font: 500 12px/22px var(--font-ui);
    white-space: nowrap;
    box-shadow: none;
    z-index: 2;
    transition: background-color var(--fast);
  }
  @media (hover: hover) {
    .promote:hover {
      border-style: solid;
      background: var(--warn-soft);
      transform: none;
    }
  }
  .promote:focus-visible {
    border-style: solid;
    z-index: 3;
  }
  .left-out {
    position: absolute;
    left: 0;
    right: 0;
    border-top: 1px dashed var(--line-strong);
    background:
      repeating-linear-gradient(135deg, var(--overlay-hatch-faint) 0 2px, transparent 2px 10px),
      var(--overlay-muted);
    pointer-events: none;
  }
  .left-out span {
    position: absolute;
    top: var(--space-1);
    left: var(--space-1);
    padding: 0 var(--space-half);
    font: 500 11px/16px var(--font-ui);
    color: var(--ink-2);
    background: var(--surface);
    border-radius: var(--radius-xs);
    white-space: nowrap;
  }
  .skipped {
    position: absolute;
    left: 0;
    right: 0;
    border-top: 3px dotted var(--warn);
    pointer-events: none;
  }
</style>
