<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';
  import type { BatchSource } from '../../batch';
  import type { Plan, RuleSet } from '../../engine';
  import type { PDFDocumentProxy } from '../../pdf/pdfjs';
  import { optionsFrom } from '../../ruleSets/starters';
  import type { RuleSetError } from '../../ruleSets/validate';
  import { EngineClient } from '../../worker/engineClient';
  import { dragBand, previewOverlays, readout } from './preview';
  import type { PreviewPaper } from './previewPapers';
  import type { SampleRun } from './sections/types';

  interface Props {
    // The paper to run the rules on; null shows no pages and no readout.
    paper: PreviewPaper | null;
    // Rule Set mode's draft; dragging a manual band edits it.
    ruleSet: RuleSet;
    errors: RuleSetError[];
    // Called with each new run of the preview.
    onrun?: (run: SampleRun) => void;
    // The left of the stage bar: which paper the preview is on.
    source: Snippet;
    // Shown under the stage bar, above the pages.
    children?: Snippet;
  }

  let { paper, ruleSet = $bindable(), errors, onrun, source, children }: Props = $props();

  // Pixels per point the pages are drawn at; CSS scales them to fit.
  const RENDER_SCALE = 1.5;
  // Wait this long after the last change before running the rules again.
  const DEBOUNCE_MS = 250;
  // Keyboard step for a band edge, as a fraction of page height.
  const KEY_STEP = 0.005;

  let bytes = $state.raw<Uint8Array | null>(null);
  let doc = $state.raw<PDFDocumentProxy | null>(null);
  let sizes = $state.raw<{ width: number; height: number }[]>([]);
  let plan = $state.raw<Plan | null>(null);
  let error = $state('');
  let engine: EngineClient | null = null;
  let runId = 0;

  const heights = $derived(sizes.map((s) => s.height));
  const overlays = $derived(plan ? previewOverlays(plan, heights) : []);
  const manual = $derived(ruleSet.ignoreZones.mode === 'manual' ? ruleSet.ignoreZones : null);
  const status = $derived(!paper ? '' : errors.length ? 'Fix the rule set to update the preview' : plan ? readout(plan) : 'Reading the paper…');
  const nothingFound = $derived(!errors.length && plan !== null && (plan.status !== 'ok' || plan.questions.length === 0));

  // pdf.js is loaded on the main thread only once Rule Set mode opens.
  let pdfjsLoad: Promise<typeof import('../../pdf/pdfjs')> | null = null;
  function loadPdfjs() {
    pdfjsLoad ??= Promise.all([import('../../pdf/pdfjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]).then(([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    });
    return pdfjsLoad;
  }

  // The file shown; it stays the same object while the batch around it changes.
  const file = $derived(paper?.source ?? null);

  // Reads the paper shown, and its pages, whenever it changes.
  $effect(() => {
    const shown = file;
    let stale = false;
    let loaded: PDFDocumentProxy | null = null;
    bytes = null;
    plan = null;
    sizes = [];
    doc = null;
    error = '';
    if (shown) void load(shown);
    async function load(shown: BatchSource) {
      try {
        const read = new Uint8Array(await shown.arrayBuffer());
        if (stale) return;
        bytes = read;
        const pdfjs = await loadPdfjs();
        loaded = await pdfjs.getDocument({ data: read.slice() }).promise;
        if (stale) return void loaded.loadingTask.destroy();
        const pageSizes = [];
        for (let n = 1; n <= loaded.numPages; n++) {
          const [x0, y0, x1, y1] = (await loaded.getPage(n)).view;
          pageSizes.push({ width: x1 - x0, height: y1 - y0 });
        }
        if (stale) return;
        doc = loaded;
        sizes = pageSizes;
      } catch {
        if (!stale) error = `Couldn’t show ${shown.name}.`;
      }
    }
    return () => {
      stale = true;
      void loaded?.loadingTask.destroy();
    };
  });

  // Runs the rules again whenever the draft or the paper changes. A broken draft is not run.
  $effect(() => {
    const snapshot = $state.snapshot(ruleSet) as RuleSet;
    const source = bytes;
    const run = ++runId;
    if (errors.length > 0 || !source) return;
    const timer = setTimeout(async () => {
      try {
        engine ??= new EngineClient();
        const result = await engine.build(source.slice(), { ruleSet: snapshot, options: optionsFrom(snapshot), edits: {} });
        if (run !== runId) return;
        plan = result.plan;
      } catch (e) {
        if (run === runId) error = e instanceof Error ? e.message : String(e);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  });

  $effect(() => {
    onrun?.({ plan, heights });
  });

  function renderPage(canvas: HTMLCanvasElement, pageNumber: number) {
    let task: { cancel: () => void } | null = null;
    doc?.getPage(pageNumber).then((page) => {
      const viewport = page.getViewport({ scale: RENDER_SCALE });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const render = page.render({ canvas, viewport });
      task = render;
      render.promise.catch(() => {});
    });
    return { destroy: () => task?.cancel() };
  }

  let drag: { edge: 'top' | 'bottom'; page: HTMLElement } | null = null;

  function startDrag(event: PointerEvent, edge: 'top' | 'bottom') {
    const handle = event.currentTarget as HTMLElement;
    handle.setPointerCapture(event.pointerId);
    drag = { edge, page: handle.closest('.page') as HTMLElement };
    event.preventDefault();
  }

  function moveDrag(event: PointerEvent) {
    if (!drag || !manual) return;
    const rect = drag.page.getBoundingClientRect();
    ruleSet.ignoreZones = dragBand(manual, drag.edge, (event.clientY - rect.top) / rect.height);
  }

  function nudge(event: KeyboardEvent, edge: 'top' | 'bottom') {
    if (!manual) return;
    const step = { ArrowUp: -KEY_STEP, ArrowDown: KEY_STEP }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const y = edge === 'top' ? manual.top + step : 1 - manual.bottom + step;
    ruleSet.ignoreZones = dragBand(manual, edge, y);
  }

  const pct = (fraction: number) => `${fraction * 100}%`;
  const percent = (fraction: number) => Math.round(fraction * 1000) / 10;

  onDestroy(() => {
    runId++;
    engine?.terminate();
  });
</script>

<div class="stagebar">
  {@render source()}
  <span class="found" role="status">
    {#if status}<span class="dot" class:warn={nothingFound} class:wait={!plan || errors.length > 0}></span>{status}{/if}
  </span>
</div>

{@render children?.()}

{#if error}
  <p class="error" role="alert">{error}</p>
{/if}

{#if paper}
  {#key doc}
    <!-- Focusable, so the pages can be scrolled from the keyboard. -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="pages" role="region" aria-label="Pages of {paper.name}" tabindex="0">
      {#each sizes as size, i (i)}
        <div class="page" style:aspect-ratio="{size.width} / {size.height}">
          <div class="page-image" role="img" aria-label="{paper.name}, page {i + 1} of {sizes.length}">
            <canvas use:renderPage={i + 1}></canvas>
          </div>
          {#each overlays[i] ?? [] as box, b (b)}
            {#if !(manual && box.kind === 'ignore')}
              <div class="box {box.kind}" style:top={pct(box.top)} style:height={pct(box.bottom - box.top)} aria-hidden="true">
                <!-- Sub-parts show only their outline, so their tags never cover the question's own label. -->
                {#if box.label && box.kind !== 'part'}<span class="tag">{box.label}</span>{/if}
              </div>
            {/if}
          {/each}
          {#if manual}
            <div class="box ignore top" style:top="0" style:height={pct(manual.top)} aria-hidden="true"></div>
            <div class="box ignore bottom" style:top={pct(1 - manual.bottom)} style:height={pct(manual.bottom)} aria-hidden="true"></div>
            {#each [{ edge: 'top' as const, at: manual.top, value: manual.top }, { edge: 'bottom' as const, at: 1 - manual.bottom, value: manual.bottom }] as h (h.edge)}
              <div
                class="handle {h.edge}"
                style:top={pct(h.at)}
                role="slider"
                tabindex="0"
                aria-label="{h.edge === 'top' ? 'Top' : 'Bottom'} ignore zone edge, page {i + 1}"
                aria-orientation="vertical"
                aria-valuemin={0}
                aria-valuemax={90}
                aria-valuenow={percent(h.value)}
                aria-valuetext="{percent(h.value)}% of the page"
                onpointerdown={(e) => startDrag(e, h.edge)}
                onpointermove={moveDrag}
                onpointerup={() => (drag = null)}
                onpointercancel={() => (drag = null)}
                onkeydown={(e) => nudge(e, h.edge)}
              >
                <span class="grip" aria-hidden="true"></span>
                <span class="zlabel" aria-hidden="true">Ignored · {percent(h.value)}%</span>
              </div>
            {/each}
          {/if}
        </div>
      {/each}
    </div>
  {/key}
{/if}

<style>
  /* Same 52px band as the first section heading on the left, so both rules line up. */
  .stagebar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    height: 52px;
    box-sizing: border-box;
    padding: 0 var(--space-3);
    white-space: nowrap;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    flex: none;
  }
  .found {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font: 500 13px/1.3 var(--font-ui);
    color: var(--ink);
  }
  .error {
    margin: var(--space-2) var(--space-3) 0;
    color: var(--danger);
  }
  .pages {
    flex: 1;
    overflow: auto;
    padding: var(--space-4);
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 420px));
    justify-content: center;
    align-content: start;
    gap: var(--space-4);
  }
  .pages:focus-visible {
    outline-offset: -2px;
  }
  .page {
    position: relative;
    background: var(--paper);
    border-radius: var(--radius-xs);
    box-shadow: var(--e2);
  }
  .page-image {
    height: 100%;
    border-radius: inherit;
    overflow: hidden;
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: inherit;
  }
  .box {
    position: absolute;
    left: 6%;
    right: 6%;
    box-sizing: border-box;
    pointer-events: none;
  }
  /* A thin graphite outline and no fill: yellow is kept for the selected question in the editor. */
  .question {
    border: 1px solid var(--accent);
    border-radius: var(--radius-xs);
  }
  .part {
    left: 7%;
    right: 7%;
    border: 1.5px dashed color-mix(in srgb, var(--accent) 55%, transparent);
    border-radius: var(--radius-xs);
  }
  .tag {
    position: absolute;
    top: 0;
    right: var(--space-1);
    transform: translateY(-50%);
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--accent);
    color: var(--accent-ink);
    font: 600 10px/1.2 var(--font-ui);
    white-space: nowrap;
  }
  .ignore {
    left: 0;
    right: 0;
    background: repeating-linear-gradient(135deg, var(--overlay-hatch-faint) 0 6px, var(--overlay-hatch) 6px 12px);
  }
  .ignore.top {
    border-bottom: 1.5px solid var(--control);
  }
  .ignore.bottom {
    border-top: 1.5px solid var(--control);
  }
  .end {
    border-top: 2px dashed var(--ink-2);
  }
  .end .tag {
    background: var(--ink-2);
  }
  /* The whole width of the edge can be grabbed; the pill in the middle shows where. */
  .handle {
    position: absolute;
    left: 0;
    right: 0;
    height: 16px;
    margin-top: -8px;
    cursor: ns-resize;
    touch-action: none;
  }
  .grip {
    position: absolute;
    left: 50%;
    top: 0;
    width: 44px;
    height: 16px;
    margin-left: -22px;
    box-sizing: border-box;
    border: 1px solid var(--control);
    border-radius: 999px;
    background: var(--raised)
      repeating-linear-gradient(to right, transparent 0 15px, var(--control) 15px 16px, transparent 16px 19px, var(--control) 19px 20px, transparent 20px 23px, var(--control) 23px 24px, transparent 24px)
      center / 100% 8px no-repeat;
    box-shadow: var(--e1);
    transition:
      border-color var(--fast),
      box-shadow var(--fast);
  }
  .zlabel {
    position: absolute;
    left: calc(50% + 32px);
    padding: 2px 8px;
    background: var(--raised);
    border-radius: 999px;
    box-shadow: var(--e1);
    color: var(--muted);
    font: 500 11px/1.3 var(--font-ui);
    white-space: nowrap;
  }
  .handle.top .zlabel {
    bottom: 12px;
  }
  .handle.bottom .zlabel {
    top: 12px;
  }
  .handle:focus-visible {
    outline-offset: 0;
  }
  .handle:focus-visible .grip {
    border-color: var(--ink);
    box-shadow: var(--e2);
  }
  @media (hover: hover) {
    .handle:hover .grip {
      border-color: var(--ink);
      box-shadow: var(--e2);
    }
  }
  @media (max-width: 75rem) {
    .pages {
      grid-template-columns: minmax(0, 440px);
      padding: var(--space-3);
    }
  }
</style>
