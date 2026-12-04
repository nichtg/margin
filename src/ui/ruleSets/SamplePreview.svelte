<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Plan, RuleSet } from '../../engine';
  import type { PDFDocumentProxy } from '../../pdf/pdfjs';
  import { optionsFrom } from '../../ruleSets/starters';
  import type { RuleSetError } from '../../ruleSets/validate';
  import { EngineClient } from '../../worker/engineClient';
  import { dragBand, previewOverlays } from './preview';
  import { takeFiles } from '../files';

  interface Props {
    // The editor's draft; dragging a Manual band edits it.
    ruleSet: RuleSet;
    errors: RuleSetError[];
    // Called with each new Plan of the sample and its page heights in points.
    onplan?: (plan: Plan, heights: number[]) => void;
  }

  let { ruleSet = $bindable(), errors, onplan }: Props = $props();

  // Pixels per point the pages are drawn at; CSS scales them to fit.
  const RENDER_SCALE = 1.5;
  // Wait this long after the last change before re-running the sample.
  const DEBOUNCE_MS = 250;
  // Keyboard step for a band edge, as a fraction of page height.
  const KEY_STEP = 0.005;

  // The sample is held in memory only, like every Source PDF, and dropped
  // when the editor closes.
  let sampleName = $state('');
  let bytes = $state.raw<Uint8Array | null>(null);
  let doc = $state.raw<PDFDocumentProxy | null>(null);
  let sizes = $state.raw<{ width: number; height: number }[]>([]);
  let plan = $state.raw<Plan | null>(null);
  let running = $state(false);
  let error = $state('');
  let engine: EngineClient | null = null;
  let runId = 0;

  const heights = $derived(sizes.map((s) => s.height));
  const overlays = $derived(plan ? previewOverlays(plan, heights) : []);
  const manual = $derived(ruleSet.ignoreZones.mode === 'manual' ? ruleSet.ignoreZones : null);

  // pdf.js is loaded on the main thread only once a sample is picked.
  async function loadPdfjs() {
    const [pdfjs, worker] = await Promise.all([
      import('../../pdf/pdfjs'),
      import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
    ]);
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    return pdfjs;
  }

  async function pick(event: Event) {
    const [file] = takeFiles(event);
    if (!file) return;
    await clear();
    try {
      const data = new Uint8Array(await file.arrayBuffer());
      const loaded = await (await loadPdfjs()).getDocument({ data: data.slice() }).promise;
      const pageSizes = [];
      for (let n = 1; n <= loaded.numPages; n++) {
        const [x0, y0, x1, y1] = (await loaded.getPage(n)).view;
        pageSizes.push({ width: x1 - x0, height: y1 - y0 });
      }
      sampleName = file.name;
      doc = loaded;
      sizes = pageSizes;
      bytes = data;
    } catch (e) {
      error = `Couldn't open ${file.name}: ${e instanceof Error ? e.message : String(e)}`;
    }
  }

  async function clear() {
    runId++;
    const old = doc;
    bytes = null;
    doc = null;
    sizes = [];
    plan = null;
    sampleName = '';
    error = '';
    await old?.loadingTask.destroy();
  }

  // Re-run the sample whenever the draft changes. A broken draft is not run.
  $effect(() => {
    const snapshot = $state.snapshot(ruleSet) as RuleSet;
    const source = bytes;
    if (!source || errors.length > 0) return;
    const run = ++runId;
    const timer = setTimeout(async () => {
      running = true;
      try {
        engine ??= new EngineClient();
        const result = await engine.build(source.slice(), snapshot, optionsFrom(snapshot));
        if (run !== runId) return;
        plan = result.plan;
        error = '';
        onplan?.(result.plan, heights);
      } catch (e) {
        if (run === runId) error = e instanceof Error ? e.message : String(e);
      } finally {
        if (run === runId) running = false;
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  });

  function renderPage(canvas: HTMLCanvasElement, pageNumber: number) {
    let task: { cancel: () => void } | null = null;
    doc?.getPage(pageNumber).then((page) => {
      const viewport = page.getViewport({ scale: RENDER_SCALE });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const render = page.render({ canvas, viewport });
      task = render;
      render.promise.catch(() => {}); // cancelled when the sample changes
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

  function summary(p: Plan): string {
    if (p.status !== 'ok') return p.message ?? p.status;
    const count = `${p.questions.length} Question${p.questions.length === 1 ? '' : 's'}`;
    const end = p.endMarker ? `, ending at "${p.endMarker.text}"` : '';
    return `${count} found${end}.`;
  }

  onDestroy(() => {
    runId++;
    doc?.loadingTask.destroy();
    engine?.terminate();
  });
</script>

<fieldset class="preview">
  <legend>Preview</legend>
  <small>Pick a sample Source PDF to see what this Rule Set finds. It stays on this device and is not saved.</small>
  <label>
    Sample Source PDF
    <input type="file" accept="application/pdf,.pdf" onchange={pick} />
  </label>
  {#if sampleName}
    <p class="status" aria-live="polite">
      <strong>{sampleName}</strong>:
      {#if errors.length}
        fix the errors above to update the preview.
      {:else if running && !plan}
        reading…
      {:else if plan}
        {summary(plan)}
      {/if}
      <button type="button" onclick={clear}>Remove sample</button>
    </p>
  {/if}
  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}

  {#if doc}
    <div class="pages">
      {#each sizes as size, i (i)}
        <div class="page" style:aspect-ratio="{size.width} / {size.height}">
          <canvas use:renderPage={i + 1} aria-label="Page {i + 1}"></canvas>
          {#each overlays[i] ?? [] as box, b (b)}
            {#if !(manual && box.kind === 'ignore')}
              <div class="box {box.kind}" style:top={pct(box.top)} style:height={pct(box.bottom - box.top)} title={box.label}>
                {#if box.label}<span>{box.label}</span>{/if}
              </div>
            {/if}
          {/each}
          {#if manual}
            <div class="box ignore" style:top="0" style:height={pct(manual.top)}></div>
            <div class="box ignore" style:top={pct(1 - manual.bottom)} style:height={pct(manual.bottom)}></div>
            {#each [{ edge: 'top' as const, at: manual.top, value: manual.top }, { edge: 'bottom' as const, at: 1 - manual.bottom, value: manual.bottom }] as h (h.edge)}
              <div
                class="handle"
                style:top={pct(h.at)}
                role="slider"
                tabindex="0"
                aria-label="{h.edge === 'top' ? 'Top' : 'Bottom'} Ignore Zone edge, page {i + 1}"
                aria-orientation="vertical"
                aria-valuemin={0}
                aria-valuemax={90}
                aria-valuenow={Math.round(h.value * 1000) / 10}
                aria-valuetext="{Math.round(h.value * 1000) / 10}% of the page"
                onpointerdown={(e) => startDrag(e, h.edge)}
                onpointermove={moveDrag}
                onpointerup={() => (drag = null)}
                onpointercancel={() => (drag = null)}
                onkeydown={(e) => nudge(e, h.edge)}
              ></div>
            {/each}
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</fieldset>

<style>
  .preview {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .status {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    align-items: center;
    margin: 0;
  }
  .error {
    color: var(--danger);
  }
  .pages {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
    gap: var(--space-2);
    max-height: 80vh;
    overflow-y: auto;
  }
  .page {
    position: relative;
    border: 1px solid var(--line);
    background: var(--paper);
    box-shadow: var(--e1);
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
  .box {
    position: absolute;
    left: 0;
    right: 0;
    box-sizing: border-box;
    pointer-events: none;
  }
  .box span {
    position: absolute;
    top: 0;
    left: 0;
    padding: 0 var(--space-half);
    font-size: 11px;
    color: var(--accent-ink);
    background: var(--accent);
  }
  .question {
    border: 2px solid var(--accent);
    background: var(--overlay-question);
  }
  .ignore {
    background: repeating-linear-gradient(45deg, var(--overlay-hatch) 0 6px, var(--overlay-hatch-faint) 6px 12px);
  }
  .end {
    border-top: 3px dashed var(--ink-2);
  }
  .end span {
    background: var(--ink-2);
  }
  .handle {
    position: absolute;
    left: 0;
    right: 0;
    height: 14px;
    margin-top: -7px;
    cursor: ns-resize;
    touch-action: none;
    background: linear-gradient(transparent 5px, var(--warn) 5px 9px, transparent 9px);
  }
  .handle:focus-visible {
    outline-offset: 0;
  }
</style>
