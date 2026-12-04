<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import type { BatchSource } from '../../batch/runBatch';
  import { QUESTION_KINDS } from '../../engine/questionKinds';
  import type { Plan, PlannedQuestion, ReviewOverrides } from '../../engine/types';
  import type { PDFDocumentProxy } from '../../pdf/pdfjs';
  import { planSummary, rejectedReason, reviewOverlays, toggleOverride } from './review';

  interface Props {
    // The Source PDF; read again here only to draw its pages.
    source: BatchSource;
    plan: Plan;
    overrides: ReviewOverrides;
    // Called with the student's changes; the Worksheet is rebuilt from them.
    onchange: (overrides: ReviewOverrides) => void;
    onclose: () => void;
    // True while the Worksheet is being rebuilt.
    rebuilding?: boolean;
  }

  let { source, plan, overrides, onchange, onclose, rebuilding = false }: Props = $props();

  // Pixels per point the pages are drawn at; CSS scales them to fit.
  const RENDER_SCALE = 1.5;

  let doc = $state.raw<PDFDocumentProxy | null>(null);
  let sizes = $state.raw<{ width: number; height: number }[]>([]);
  let error = $state('');
  let closed = false;

  const overlays = $derived(reviewOverlays(plan, sizes.map((s) => s.height)));

  // pdf.js is loaded on the main thread only once Review opens.
  onMount(async () => {
    try {
      const [pdfjs, worker] = await Promise.all([import('../../pdf/pdfjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]);
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      const loaded = await pdfjs.getDocument({ data: new Uint8Array(await source.arrayBuffer()) }).promise;
      const pageSizes = [];
      for (let n = 1; n <= loaded.numPages; n++) {
        const [x0, y0, x1, y1] = (await loaded.getPage(n)).view;
        pageSizes.push({ width: x1 - x0, height: y1 - y0 });
      }
      if (closed) return void loaded.loadingTask.destroy();
      doc = loaded;
      sizes = pageSizes;
    } catch (e) {
      error = `Couldn't show ${source.name}: ${e instanceof Error ? e.message : String(e)}`;
    }
  });

  onDestroy(() => {
    closed = true;
    doc?.loadingTask.destroy();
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

  const canSplit = (q: PlannedQuestion) => q.kind !== 'plain' && !q.discarded;
  const pct = (fraction: number) => `${fraction * 100}%`;
</script>

<section class="review" aria-label="Review {source.name}">
  <header>
    <h2>Review: {source.name}</h2>
    <span aria-live="polite">{rebuilding ? 'Updating the Worksheet…' : planSummary(plan)}</span>
    <button type="button" onclick={onclose}>Close Review</button>
  </header>
  <p><small>Review is optional. Changes here update this Worksheet, on its own and in the ZIP.</small></p>

  <table>
    <thead>
      <tr><th>Question</th><th>Page</th><th>Kind</th><th>Split at Sub-parts</th><th>Discard</th></tr>
    </thead>
    <tbody>
      {#each plan.questions as q (q.number)}
        <tr class:discarded={q.discarded}>
          <td>{q.labelText}</td>
          <td>{q.regions[0]?.page ?? ''}</td>
          <td>{QUESTION_KINDS[q.kind].name}{q.subParts.length ? ` (${q.subParts.map((s) => s.label).join(' ')})` : ''}</td>
          <td>
            <input
              type="checkbox"
              data-split={q.number}
              aria-label="Split {q.labelText} at Sub-parts"
              checked={q.split && !q.discarded}
              disabled={!canSplit(q) || rebuilding}
              onchange={() => onchange(toggleOverride(overrides, 'splitFlips', q.number))}
            />
          </td>
          <td>
            <input
              type="checkbox"
              aria-label="Discard {q.labelText}"
              checked={q.discarded}
              disabled={rebuilding}
              onchange={() => onchange(toggleOverride(overrides, 'discarded', q.number))}
            />
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
  <p><small>A discarded Question is not a Question on the Worksheet: its content runs on from the Question before it, or goes with Front Matter if no Question comes before it.</small></p>

  {#if plan.rejectedCandidates.length}
    <h3>Label matches not taken as Questions</h3>
    <ul>
      {#each plan.rejectedCandidates as c, j (j)}
        <li>Page {c.page}: "{c.lineText}": {rejectedReason(c.reason)}</li>
      {/each}
    </ul>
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
            <div
              class="box {box.kind}"
              class:discarded={box.kind === 'question' && box.discarded}
              style:top={pct(box.top)}
              style:height={pct(box.bottom - box.top)}
              title={box.label}
            >
              <span>{box.label}</span>
            </div>
          {/each}
        </div>
      {/each}
    </div>
  {/if}
</section>

<style>
  .review {
    margin-top: var(--space-1);
    padding: var(--space-2);
    align-self: stretch;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--surface);
  }
  header {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-2);
    align-items: center;
  }
  h2 {
    font-size: 20px;
    margin: 0;
    overflow-wrap: anywhere;
  }
  table {
    border-collapse: collapse;
    width: 100%;
  }
  th,
  td {
    text-align: left;
    padding: var(--space-half) var(--space-1);
    border-bottom: 1px solid var(--line);
  }
  th {
    color: var(--muted);
    font-weight: 600;
    font-size: 13px;
  }
  tr.discarded td:first-child {
    text-decoration: line-through;
    color: var(--muted);
  }
  .error {
    color: var(--danger);
  }
  .pages {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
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
  .question.discarded {
    border-style: dashed;
    border-color: var(--control);
    background: var(--overlay-muted);
  }
  .question.discarded span {
    background: var(--ink-2);
  }
  .sub-part {
    left: 12px;
    border-left: 4px solid var(--ok);
    border-top: 1px dashed var(--ok);
  }
  .sub-part span {
    left: auto;
    right: 0;
    background: var(--ok);
  }
  .rejected {
    border-top: 3px dotted var(--warn);
  }
  .rejected span {
    left: auto;
    right: 0;
    background: var(--warn-ink);
  }
</style>
