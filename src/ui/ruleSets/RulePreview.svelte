<script lang="ts">
  import { onDestroy, tick, untrack, type Snippet } from 'svelte';
  import type { BatchSource } from '../../batch';
  import type { Plan, RuleSet } from '../../engine';
  import type { PDFDocumentProxy } from '../../pdf/pdfjs';
  import { canonicalJson } from '../../ruleSets/codec';
  import { optionsFrom } from '../../ruleSets/starters';
  import type { RuleSetError, RuleSetField } from '../../ruleSets/validate';
  import { EngineClient } from '../../worker/engineClient';
  import { foundQuestions, messageOf, previewRequest, type PreviewPaper } from '../../workspace';
  import { drawPage } from '../pageImages';
  import { addedFixes, fixResultLine, undoableFix, withFix, withoutLatest, type BatchCount, type FixUpdate, type LabelFixStep } from './fixHistory';
  import { proto } from '../prototype/state.svelte';
  import Zoomer from '../prototype/Zoomer.svelte';
  import NearMisses from './NearMisses.svelte';
  import { batchFinding, nearMissBoxes, nearMissReport, previewOverlays, readout, type NearMissReport } from './preview';
  import type { SampleRun } from './sections/types';
  import WorksheetPages from './WorksheetPages.svelte';
  import {
    affectedView,
    changedWorkingSpaces,
    PREVIEW_WAITING,
    previewSummary,
    switchNote,
    workingSpaceCount,
    worksheetPreview,
    type PreviewShowing,
    type PreviewSummary,
    type PreviewView,
    type SwitchNote,
  } from './worksheetPreview';
  import ZoneHandles from './ZoneHandles.svelte';

  interface Props {
    paper: PreviewPaper | null;
    batch: PreviewPaper[];
    ruleSet: RuleSet;
    errors: RuleSetError[];
    labelsMissing?: boolean;
    onrun?: (run: SampleRun) => void;
    onshowfield: (field: RuleSetField) => void;
    view?: PreviewView;
    affected?: PreviewView | null;
    summary?: PreviewSummary;
    back?: Snippet;
    source: Snippet;
    children?: Snippet;
  }

  let {
    paper,
    batch,
    ruleSet = $bindable(),
    errors,
    labelsMissing = false,
    onrun,
    onshowfield,
    view = $bindable('found'),
    affected = $bindable(null),
    summary = $bindable(),
    back,
    source,
    children,
  }: Props = $props();

  const DEBOUNCE_MS = 250;
  const FLASH_MS = 700;

  let bytes = $state.raw<Uint8Array | null>(null);
  let doc = $state.raw<PDFDocumentProxy | null>(null);
  let sizes = $state.raw<{ width: number; height: number }[]>([]);
  let plan = $state.raw<Plan | null>(null);
  let builtWith = $state.raw<RuleSet | null>(null);
  let note = $state.raw<SwitchNote | null>(null);
  let flashing = $state.raw<Set<string>>(new Set());
  let previous: PreviewShowing | null = null;
  let flashTimer: ReturnType<typeof setTimeout> | undefined;
  let error = $state('');
  let zoom = $state(100);
  const likeEditor = $derived(proto.preview === 'editor');
  const named = (label: string) => label.split(/ · (?=\d+ working space)/);
  let engine: EngineClient | null = null;
  let runId = 0;

  const heights = $derived(sizes.map((s) => s.height));
  const overlays = $derived(plan ? previewOverlays(plan, heights) : []);
  const manual = $derived(ruleSet.ignoreZones.mode === 'manual' ? ruleSet.ignoreZones : null);
  const worksheet = $derived(plan && builtWith && sizes.length ? worksheetPreview(plan, optionsFrom(builtWith), sizes.map((s) => s.width)) : []);
  const shownView = $derived<PreviewView>(worksheet.length && !errors.length ? view : 'found');
  const status = $derived(
    !paper
      ? ''
      : errors.length
        ? PREVIEW_WAITING.broken
        : !plan
          ? PREVIEW_WAITING.reading
          : shownView === 'worksheet'
            ? workingSpaceCount(worksheet)
            : readout(plan),
  );

  let fixes = $state.raw<LabelFixStep[]>([]);
  let batchCount = $state.raw<BatchCount | null>(null);
  let focusFix: string | null = null;
  let nearMissList = $state<HTMLElement>();

  const drafted = $derived($state.snapshot(ruleSet) as RuleSet);
  const undoable = $derived(undoableFix(fixes, paper?.source, drafted.questionLabel));
  const added = $derived(addedFixes(fixes, paper?.source, undoable));
  const result = $derived(fixResultLine({ undoable, plan, builtWith, ruleSet: drafted, batchCount }));

  const NO_REPORT: NearMissReport = { kind: 'none' };
  const report = $derived(plan && !errors.length ? nearMissReport(plan, ruleSet, added) : NO_REPORT);

  async function fix(group: number) {
    if (report.kind !== 'fixable' || !paper) return;
    apply(withFix(fixes, drafted, report.groups[group], paper.source));
    await tick();
    nearMissList?.querySelector<HTMLElement>('[data-undo]')?.focus();
  }

  function undo() {
    if (!undoable) return;
    focusFix = undoable.form;
    apply(withoutLatest(fixes, undoable));
  }

  function apply(update: FixUpdate) {
    fixes = update.steps;
    ruleSet.questionLabel = update.questionLabel;
  }

  $effect(() => {
    if (report.kind !== 'fixable' || focusFix === null) return;
    const button = nearMissList?.querySelector<HTMLElement>(`[data-fix="${CSS.escape(focusFix)}"]`);
    if (!button) return;
    focusFix = null;
    button.focus();
  });

  $effect(() => {
    if (!undoable || !batch.length || errors.length) return;
    const snapshot = drafted;
    const key = canonicalJson(snapshot);
    const papers = batch;
    let stale = false;
    const timer = setTimeout(async () => {
      engine ??= new EngineClient();
      const client = engine;
      const finding = await batchFinding(papers, snapshot, (bytes, request) => client.build(bytes, request));
      if (!stale) batchCount = { key, finding };
    }, DEBOUNCE_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  });
  const highlights = $derived(nearMissBoxes(report, sizes));
  let pointed = $state<number | null>(null);
  let pagesView = $state<HTMLElement>();

  function point(group: number | null, scroll = false) {
    pointed = group;
    if (!scroll || group === null) return;
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    pagesView?.querySelector(`[data-near-miss="${group}"]`)?.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
  }

  const nothingFound = $derived(!errors.length && plan !== null && foundQuestions(plan).length === 0);

  let pdfjsLoad: Promise<typeof import('../../pdf/pdfjs')> | null = null;
  function loadPdfjs() {
    pdfjsLoad ??= Promise.all([import('../../pdf/pdfjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]).then(([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    });
    return pdfjsLoad;
  }

  const file = $derived(paper?.source ?? null);

  $effect(() => {
    const shown = file;
    let stale = false;
    let loaded: PDFDocumentProxy | null = null;
    bytes = null;
    plan = null;
    sizes = [];
    doc = null;
    previous = null;
    note = null;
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

  $effect(() => {
    const snapshot = $state.snapshot(ruleSet) as RuleSet;
    const source = bytes;
    const findsNone = labelsMissing;
    const run = ++runId;
    if (errors.length > 0 || !source) return;
    const timer = setTimeout(async () => {
      try {
        engine ??= new EngineClient();
        const result = await engine.build(source.slice(), previewRequest(snapshot));
        if (run !== runId) return;
        plan = findsNone ? { ...result.plan, questions: [] } : result.plan;
        builtWith = snapshot;
      } catch (e) {
        if (run === runId) error = messageOf(e);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  });

  $effect(() => {
    onrun?.({ plan, heights });
  });

  $effect(() => {
    summary = previewSummary({ name: paper?.name ?? null, broken: errors.length > 0, plan, pages: worksheet, fixable: report.kind === 'fixable' });
  });

  $effect(() => {
    if (!builtWith || !sizes.length) return;
    const now: PreviewShowing = { ruleSet: builtWith, found: overlays, worksheet };
    untrack(() => {
      if (previous && previous.ruleSet !== now.ruleSet) {
        affected = affectedView(previous, now) ?? affected;
        note = switchNote(shownView, previous, now);
        showFlash(changedWorkingSpaces(previous.worksheet, now.worksheet));
      }
    });
    previous = now;
  });

  function showFlash(changed: Set<string>) {
    clearTimeout(flashTimer);
    flashing = changed;
    flashTimer = setTimeout(() => (flashing = new Set()), FLASH_MS);
  }

  function show(next: PreviewView) {
    view = next;
    note = null;
  }

  const renderPage = (canvas: HTMLCanvasElement, pageNumber: number) => drawPage(doc, canvas, pageNumber);

  const pct = (fraction: number) => `${fraction * 100}%`;

  onDestroy(() => {
    runId++;
    clearTimeout(flashTimer);
    engine?.terminate();
  });
</script>

<div class="stagebar">
  {@render back?.()}
  {#if paper}
    <div class="view-switch" role="group" aria-label="Preview shows">
      <button type="button" class:on={shownView === 'found'} aria-pressed={shownView === 'found'} onclick={() => show('found')}>Questions found</button>
      <button type="button" class:on={shownView === 'worksheet'} aria-pressed={shownView === 'worksheet'} disabled={!worksheet.length || errors.length > 0} onclick={() => show('worksheet')}
        >Worksheet</button
      >
    </div>
  {/if}
  {@render source()}
  {#if likeEditor}{#if paper}<Zoomer bind:zoom />{/if}{:else}
  <span class="found" role="status">
    {#if status}<span class="dot" class:warn={nothingFound} class:wait={!plan || errors.length > 0}></span>{status}{/if}
  </span>
  {/if}
</div>

{@render children?.()}

{#if paper && note && note.view !== shownView}
  <p class="note" role="status">{note.text} <button type="button" class="switch-view" onclick={() => show(note!.view)}>{note.action}</button></p>
{/if}
{#if paper && shownView === 'worksheet' && !likeEditor}
  <p class="caption">Each question is followed by its working space. Working space is blank here: lined or grid is chosen in batch settings.</p>
{/if}

{#if error}
  <p class="error" role="alert">{error}</p>
{/if}

<div class="proto-view" style:--zoom={zoom / 100}>
{#if paper && shownView === 'worksheet' && doc && plan?.layout}
  <WorksheetPages {doc} pages={worksheet} pageSize={plan.layout.pageSize} {sizes} {flashing} name={paper.name} />
{:else if paper}
  {#key doc}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="pages" role="region" aria-label="Pages of {paper.name}" tabindex="0" bind:this={pagesView}>
      <NearMisses bind:list={nearMissList} {report} {result} onpoint={point} {onshowfield} onfix={fix} onundo={undo} />
      {#each sizes as size, i (i)}
        <div class="page" style:aspect-ratio="{size.width} / {size.height}">
          <div class="page-image" role="img" aria-label="{paper.name}, page {i + 1} of {sizes.length}">
            <canvas use:renderPage={i + 1}></canvas>
          </div>
          {#each overlays[i] ?? [] as box, b (b)}
            {#if likeEditor && box.kind === 'question'}
              {@const [name, count] = named(box.label ?? '')}
              <div class="qe-q" style:top={pct(box.top)} style:height={pct(box.bottom - box.top)} aria-hidden="true">
                <span class="qe-tag">{name}</span>
                {#if count}<span class="qe-count">{count}</span>{/if}
              </div>
            {:else if likeEditor && box.kind === 'part'}
              <div class="qe-part" style:top={pct(box.top)} style:height={pct(box.bottom - box.top)} aria-hidden="true"><span class="qe-tag">{box.label}</span></div>
            {:else if !(manual && box.kind === 'ignore')}
              <div class="box {box.kind}" style:top={pct(box.top)} style:height={pct(box.bottom - box.top)} aria-hidden="true">
                {#if box.label && box.kind !== 'part'}<span class="tag">{box.label}</span>{/if}
              </div>
            {/if}
          {/each}
          {#each highlights[i] ?? [] as box, h (h)}
            <div
              class="near-miss"
              class:pointed={pointed === box.group}
              data-near-miss={box.group}
              style:top={pct(box.top)}
              style:height={pct(box.bottom - box.top)}
              style:left={pct(box.left)}
              style:width={pct(box.right - box.left)}
              aria-hidden="true"
            ></div>
          {/each}
          {#if manual}
            <div class="box ignore top" style:top="0" style:height={pct(manual.top)} aria-hidden="true"></div>
            <div class="box ignore bottom" style:top={pct(1 - manual.bottom)} style:height={pct(manual.bottom)} aria-hidden="true"></div>
            <ZoneHandles zones={manual} page={i + 1} onmove={(zones) => (ruleSet.ignoreZones = zones)} />
          {/if}
        </div>
      {/each}
    </div>
  {/key}
{/if}
</div>
{#if paper && likeEditor}
  <div class="proto-status">
    <span role="status">{#if status}<span class="dot" class:warn={nothingFound} class:wait={!plan || errors.length > 0}></span>{status}{/if}</span>
    {#if shownView === 'worksheet'}<span>Working space is blank here: lined or grid is chosen in batch settings.</span>{/if}
  </div>
{/if}

<style>
  .stagebar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-1) var(--space-2);
    min-height: 52px;
    box-sizing: border-box;
    padding: var(--space-1) var(--space-3);
    white-space: nowrap;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    flex: none;
  }
  .found {
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font: 500 13px/1.3 var(--font-ui);
    color: var(--ink);
  }
  .stagebar .view-switch {
    flex: none;
  }
  .note,
  .caption {
    margin: 0;
    padding: var(--space-1) var(--space-3);
    border-bottom: 1px solid var(--line);
    font: 13px/1.4 var(--font-ui);
    flex: none;
  }
  .note {
    background: var(--accent-soft);
    color: var(--ink);
  }
  .caption {
    color: var(--muted);
  }
  .switch-view {
    display: inline;
    min-height: 0;
    height: auto;
    margin-left: var(--space-1);
    padding: 0;
    border: 0;
    background: none;
    box-shadow: none;
    color: var(--ink);
    font: 600 13px/1.4 var(--font-ui);
    text-decoration: underline;
    text-decoration-color: var(--control);
    text-underline-offset: 2px;
  }
  .switch-view:active {
    background: none;
    box-shadow: none;
    transform: none;
  }
  @media (hover: hover) {
    .switch-view:hover:not(:disabled) {
      border: 0;
      background: none;
      box-shadow: none;
      transform: none;
      text-decoration-color: currentColor;
    }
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
    box-shadow: 0 0 0 1px var(--line-strong);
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
    z-index: 1;
    top: 0;
    right: var(--space-1);
    transform: translateY(-50%);
    padding: 3px 7px;
    border: 1px solid var(--control);
    border-radius: 999px;
    background: var(--raised);
    color: var(--ink);
    font: 600 11px/1.2 var(--font-ui);
    white-space: nowrap;
  }
  .near-miss {
    position: absolute;
    box-sizing: content-box;
    margin: -2px;
    padding: 2px;
    border-radius: var(--radius-xs);
    background: var(--highlight);
    mix-blend-mode: multiply;
    pointer-events: none;
    transition: box-shadow var(--fast);
  }
  .near-miss.pointed {
    box-shadow: 0 0 0 2px var(--ink);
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
  @media (max-width: 75rem) {
    .pages {
      grid-template-columns: minmax(0, 440px);
      padding: var(--space-3);
    }
  }
  @media (width < 56.25rem) {
    .stagebar {
      justify-content: flex-start;
      padding: 10px 12px;
      white-space: normal;
    }
    .found {
      order: 3;
      width: 100%;
      margin-left: 0;
    }
    .note,
    .caption {
      padding: var(--space-1) 12px;
    }
    .pages {
      padding: var(--space-2);
    }
  }
</style>
