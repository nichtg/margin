<script lang="ts">
  import type { BatchSource } from '../../batch';
  import type { Edge } from '../../engine/boundaries';
  import type { PagePosition, Plan, QuestionId, RejectedCandidate } from '../../engine/types';
  import SourcePages from '../workspace/SourcePages.svelte';
  import { editorOverlays, markPoint, markTarget, nudge, positionText, questionEdges, splitPoint, type EdgeHandle, type Tool } from './editor';

  interface Props {
    // The Source PDF; read again here only to draw its pages.
    source: BatchSource;
    plan: Plan;
    selected: QuestionId | null;
    onselect: (id: QuestionId) => void;
    zoom: number;
    onpages?: (count: number) => void;
    tool?: Tool;
    // Moves where the selected question starts or ends; false when the move is refused.
    onmove?: (id: QuestionId, edge: Edge, to: PagePosition) => boolean;
    // Cuts the selected question in two at a point.
    onsplit?: (id: QuestionId, at: PagePosition) => void;
    // Marks a question by hand starting at a point, or a sub-part inside a question marked by hand.
    onmark?: (at: PagePosition) => void;
    onmarkpart?: (id: QuestionId, at: PagePosition) => void;
    // Makes a label match Margin skipped a question.
    onpromote?: (candidate: RejectedCandidate) => void;
  }

  let { source, plan, selected, onselect, zoom, onpages, tool = 'select', onmove, onsplit, onmark, onmarkpart, onpromote }: Props = $props();

  const question = $derived(plan.questions.find((q) => q.id === selected) ?? null);
  const handles = $derived(tool === 'move' && question ? questionEdges(question) : []);

  // Where a handle is while it is dragged or nudged, until the rebuilt plan puts it there.
  let movingEdge = $state.raw<{ edge: Edge; at: PagePosition } | null>(null);
  // Where the split line is, once it has moved from the middle of the question.
  let cutAt = $state.raw<PagePosition | null>(null);
  const splitLine = $derived(tool === 'split' && question ? (cutAt ?? splitPoint(question)) : null);

  // A new plan, question or tool starts the handles afresh.
  $effect(() => {
    void [plan, selected, tool];
    movingEdge = null;
    cutAt = null;
  });

  // Where the mark line is, once it has moved; kept through rebuilds so marks can follow each other down the paper.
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

  // Points per arrow key press: about a line of text, or a tenth of a page with Shift.
  const step = (e: KeyboardEvent) => (({ ArrowUp: -1, ArrowDown: 1 })[e.key] ?? 0) * (e.shiftKey ? 80 : 8);

  // The position under the pointer: on the page it is over, or the nearest page edge in the gap between pages.
  function positionUnder(event: MouseEvent, heights: number[]): PagePosition {
    const pages = (event.currentTarget as HTMLElement).closest('.pages')?.querySelectorAll<HTMLElement>('[data-page]') ?? [];
    let found: PagePosition = { page: 1, top: 0 };
    for (const [i, el] of [...pages].entries()) {
      const box = el.getBoundingClientRect();
      if (event.clientY < box.top) break;
      // Screen pixels down the page, scaled to points by the page's height in points.
      found = { page: i + 1, top: (Math.min(event.clientY - box.top, box.height) / box.height) * heights[i] };
    }
    return found;
  }

  let dragging: Edge | null = null;

  function startDrag(event: PointerEvent, edge: Edge) {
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

  function splitKeys(event: KeyboardEvent, at: PagePosition, heights: number[]) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (question) onsplit?.(question.id, at);
      return;
    }
    const by = step(event);
    if (!by) return;
    event.preventDefault();
    cutAt = nudge(at, by, heights);
  }

  // With the Split tool, the line follows the pointer over the selected question; with Mark questions, over the whole paper.
  function followPointer(event: PointerEvent, id: QuestionId | null, heights: number[]) {
    if (tool === 'split' && id !== null && id === selected) cutAt = positionUnder(event, heights);
    if (tool === 'mark') markAt = positionUnder(event, heights);
  }

  // A click with Mark questions marks there; with Split, on the selected question, cuts it; any other click selects.
  function pick(event: MouseEvent, id: QuestionId, heights: number[]) {
    if (tool === 'mark' && event.detail > 0) mark(positionUnder(event, heights));
    else if (tool === 'split' && id === selected && event.detail > 0) onsplit?.(id, positionUnder(event, heights));
    else onselect(id);
  }

  // A position as a percentage of the way through the paper, for a slider's value.
  const percentThrough = (at: PagePosition, heights: number[]) => Math.round(((at.page - 1 + at.top / heights[at.page - 1]) / heights.length) * 100);

  const pct = (fraction: number) => `${fraction * 100}%`;
</script>

{#snippet regions(page: number, heights: number[])}
  {#if tool === 'mark'}
    <!-- The whole page takes a mark; the slider below is the keyboard's way in. -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div
      class="pad"
      data-keep-selection
      onpointermove={(e) => followPointer(e, null, heights)}
      onclick={(e) => mark(positionUnder(e, heights))}
    ></div>
  {/if}
  {#each editorOverlays(plan, heights)[page - 1] ?? [] as box, b (b)}
    {#if box.kind === 'question'}
      <!-- A question's later pages are reached through its first, so only the first is in the tab order. -->
      <button
        type="button"
        class="q"
        class:sel={box.id === selected}
        class:discarded={box.discarded}
        style:top={pct(box.top)}
        style:height={pct(box.bottom - box.top)}
        aria-label={box.label}
        aria-pressed={box.id === selected}
        tabindex={box.first ? 0 : -1}
        onclick={(e) => pick(e, box.id, heights)}
        onpointermove={(e) => followPointer(e, box.id, heights)}
      >
        <span class="tag" aria-hidden="true">{box.label}</span>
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
        <span class="grip" aria-hidden="true">{h.label}</span>
      </div>
    {/if}
  {/each}
  {#if question && splitLine?.page === page}
    {@const at = splitLine}
    <div
      class="line cut"
      data-keep-selection
      style:top={pct(at.top / heights[page - 1])}
      role="slider"
      tabindex="0"
      aria-label="Where to split {question.labelText}"
      aria-keyshortcuts="Enter"
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percentThrough(at, heights)}
      aria-valuetext={positionText(at, heights)}
      onkeydown={(e) => splitKeys(e, at, heights)}
      onpointermove={(e) => followPointer(e, question.id, heights)}
      onclick={() => onsplit?.(question.id, at)}
    >
      <span class="grip" aria-hidden="true">Split here</span>
    </div>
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
        onpointermove={(e) => followPointer(e, null, heights)}
        onclick={() => mark(at)}
      >
        <span class="grip" aria-hidden="true">{markName(at) === 'sub-part' ? 'Sub-part starts here' : 'Question starts here'}</span>
      </div>
    {/if}
  {/if}
{/snippet}

{#key source}
  <SourcePages {source} {zoom} overlay={regions} {onpages} />
{/key}

<style>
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
  /* Yellow marks only the selected question. */
  .q.sel {
    border: 2px solid var(--accent);
    background: color-mix(in srgb, var(--highlight) 35%, transparent);
    z-index: 1;
  }
  .q.discarded {
    border-style: dotted;
    background: var(--overlay-muted);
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
  }
  .part {
    position: absolute;
    left: 12px;
    right: 0;
    border-top: 1px solid var(--ok);
    pointer-events: none;
  }
  /* A merged Sub-part shares the Working Space before it, so its line is dashed. */
  .part.merged {
    border-top-style: dashed;
  }
  .part .tag {
    left: auto;
    right: 0;
    background: var(--ok);
  }
  /* The selected question's start, end or split line: a 2px rule across a 24px band that is easy to grab. */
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
  /* Under the questions, so the whole page takes a mark. */
  .pad {
    position: absolute;
    inset: 0;
    cursor: crosshair;
  }
  /* A quiet dashed pill on a skipped label's line, above the question regions, that turns solid on hover or focus. */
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
  /* Muted and hatched: what the worksheet drops after the last question. */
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
  /* On the left, clear of the boundary handles on the right. */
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
