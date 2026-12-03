<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { buildItem, checkBatchSize, runBatch, zipWorksheets, type BatchItem, type BatchProgress } from '../batch';
  import type { Plan, ReviewOverrides, RuleSet, WorksheetOptions } from '../engine';
  import { optionsFrom, starterRuleSets } from '../ruleSets/starters';
  import { browserLibrary } from './ruleSets/browserLibrary';
  import RuleSetPicker from './ruleSets/RuleSetPicker.svelte';
  import { EngineClient } from '../worker/engineClient';
  import PrivacyNote from './PrivacyNote.svelte';
  import BatchSettings from './BatchSettings.svelte';
  import ReviewPanel from './review/ReviewPanel.svelte';
  import { planSummary } from './review/review';

  const engine = new EngineClient();

  interface Row {
    name: string;
    item: BatchItem | null;
    /** Object URL for this row's Worksheet, once built. */
    url: string;
    /** Kept (not its bytes) so the Worksheet can be rebuilt after Review. */
    source: File;
    overrides: ReviewOverrides;
    rebuilding: boolean;
  }

  let chosenRuleSet = $state.raw<RuleSet>(starterRuleSets[0]);
  /**
   * Per-Batch settings: reset to the Rule Set's defaults whenever another Rule
   * Set is chosen. Working Space style is a Batch setting only, so it is kept.
   */
  let batchOptions = $state<WorksheetOptions>(optionsFrom(starterRuleSets[0]));
  $effect(() => {
    const defaults = optionsFrom(chosenRuleSet);
    batchOptions = { ...defaults, workingSpaceStyle: untrack(() => batchOptions.workingSpaceStyle) };
  });
  let dragging = $state(false);
  let busy = $state(false);
  let zipping = $state(false);
  let error = $state('');
  let progress = $state<BatchProgress | null>(null);
  let rows = $state<Row[]>([]);
  /** The Rule Set and settings the current results were built with. */
  let batchUsed: { ruleSet: RuleSet; options: WorksheetOptions } | null = null;
  /** Index of the row open in Review, if any. */
  let reviewing = $state<number | null>(null);

  const built = $derived(rows.filter((r) => r.item?.worksheetPdf));

  async function process(files: File[]) {
    if (busy || files.length === 0) return;
    reset();
    const refusal = checkBatchSize(files);
    if (refusal) {
      error = refusal;
      return;
    }

    busy = true;
    rows = files.map((f) => ({ name: f.name, item: null, url: '', source: f, overrides: {}, rebuilding: false }));
    const ruleSet = chosenRuleSet;
    const options = { ...batchOptions };
    batchUsed = { ruleSet, options };
    try {
      // Each file's bytes are read only when its turn comes, then transferred to
      // the worker, so the page holds at most one Source PDF at a time.
      await runBatch(files, (bytes) => engine.build(bytes, ruleSet, options), {
        onProgress: (p) => (progress = p),
        onItem: (item, i) => {
          rows[i].item = item;
          if (item.worksheetPdf) rows[i].url = URL.createObjectURL(pdfBlob(item.worksheetPdf));
        },
      });
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      busy = false;
      progress = null;
    }
  }

  /** Rebuild one Worksheet with the student's Review changes, from its existing Plan without detecting again. */
  async function applyReview(i: number, overrides: ReviewOverrides) {
    const row = rows[i];
    if (!batchUsed || row.rebuilding) return;
    const { ruleSet, options } = batchUsed;
    row.overrides = overrides;
    row.rebuilding = true;
    const snapshot = $state.snapshot(overrides) as ReviewOverrides;
    const plan = row.item?.plan ? ($state.snapshot(row.item.plan) as Plan) : undefined;
    const item = await buildItem(row.source, (bytes) => engine.build(bytes, ruleSet, options, snapshot, plan));
    if (rows[i] !== row) return; // a new Batch replaced this one
    if (row.url) URL.revokeObjectURL(row.url);
    row.item = item;
    row.url = item.worksheetPdf ? URL.createObjectURL(pdfBlob(item.worksheetPdf)) : '';
    row.rebuilding = false;
  }

  async function downloadAll() {
    zipping = true;
    try {
      const zip = await zipWorksheets(
        rows.flatMap((r) => (r.item ? [r.item] : [])),
        new Date(),
      );
      const url = URL.createObjectURL(new Blob([zip.bytes as Uint8Array<ArrayBuffer>], { type: 'application/zip' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: zip.fileName });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      zipping = false;
    }
  }

  function pdfBlob(bytes: Uint8Array): Blob {
    return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
  }

  function summary(item: BatchItem): string {
    if (item.error) return item.error;
    const plan = item.plan!;
    if (plan.status !== 'ok') return plan.message ?? plan.status;
    return planSummary(plan);
  }

  function reset() {
    for (const r of rows) if (r.url) URL.revokeObjectURL(r.url);
    rows = [];
    reviewing = null;
    error = '';
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    dragging = false;
    process([...(event.dataTransfer?.files ?? [])]);
  }

  function onPick(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    process([...(input.files ?? [])]);
    input.value = '';
  }

  onDestroy(() => {
    reset();
    engine.terminate();
  });
</script>

<main>
  <h1>Margin</h1>
  <p>Drop up to 100 PDFs to turn them into Worksheets.</p>
  <PrivacyNote />

  <RuleSetPicker library={browserLibrary} bind:ruleSet={chosenRuleSet} disabled={busy} />

  <BatchSettings bind:options={batchOptions} disabled={busy} />

  <label
    class="drop"
    class:dragging
    class:busy
    ondragover={(e) => {
      e.preventDefault();
      dragging = true;
    }}
    ondragleave={() => (dragging = false)}
    ondrop={onDrop}
  >
    <input type="file" accept="application/pdf,.pdf" multiple disabled={busy} onchange={onPick} />
    <span aria-live="polite">
      {#if progress}
        Processing {progress.current} of {progress.total}…
      {:else}
        <span class="fine-pointer">Drop PDFs here, or click to choose them</span>
        <span class="coarse-pointer">Tap to choose PDFs</span>
      {/if}
    </span>
  </label>

  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}

  {#if built.length > 1 && !busy}
    <button class="download" onclick={downloadAll} disabled={zipping}>
      {zipping ? 'Preparing ZIP…' : `Download all (${built.length} Worksheets, ZIP)`}
    </button>
  {/if}

  {#if rows.length}
    <ul class="results">
      {#each rows as row, i (i)}
        <li>
          <div class="name">{row.name}</div>
          {#if row.item}
            {#if row.item.worksheetPdf}
              <div>{summary(row.item)}</div>
            {:else}
              <div class="error"><strong>No Worksheet:</strong> {summary(row.item)}</div>
            {/if}
            {#each row.item.plan?.warnings ?? [] as w, j (j)}
              <div class="warning"><strong>Warning:</strong> {w.message}</div>
            {/each}
            {#if row.item.plan?.rejectedCandidates.length}
              <details>
                <summary>{row.item.plan.rejectedCandidates.length} label match(es) not treated as Questions</summary>
                <ul>
                  {#each row.item.plan.rejectedCandidates as c, j (j)}
                    <li>Page {c.page}: "{c.lineText}" ({c.reason.replaceAll('-', ' ')})</li>
                  {/each}
                </ul>
              </details>
            {/if}
            {#if row.url}
              <a class="download" href={row.url} download={row.name}>Download Worksheet</a>
            {/if}
            {#if row.item.plan?.status === 'ok' && !busy}
              <button class="review-button" onclick={() => (reviewing = reviewing === i ? null : i)}>
                {reviewing === i ? 'Close Review' : 'Review'}
              </button>
            {/if}
            {#if reviewing === i && row.item.plan}
              <ReviewPanel
                source={row.source}
                plan={row.item.plan}
                overrides={row.overrides}
                rebuilding={row.rebuilding}
                onchange={(o) => applyReview(i, o)}
                onclose={() => (reviewing = null)}
              />
            {/if}
          {:else}
            <div class="pending">{busy && progress?.current === i + 1 ? 'Processing…' : 'Waiting'}</div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</main>

<style>
  main {
    max-width: 48rem;
    margin: 2rem auto;
    padding: 0 1rem;
  }
  .drop {
    display: block;
    border: 2px dashed #999;
    border-radius: 8px;
    padding: 3rem 1rem;
    text-align: center;
    cursor: pointer;
  }
  .drop.dragging {
    border-color: #2a6df4;
    background: #eef3fe;
  }
  .drop.busy {
    cursor: progress;
  }
  /* Visually hidden rather than display: none, so mobile browsers still open the file picker. */
  .drop {
    position: relative;
  }
  .drop input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    overflow: hidden;
  }
  .coarse-pointer {
    display: none;
  }
  @media (pointer: coarse) {
    .fine-pointer {
      display: none;
    }
    .coarse-pointer {
      display: inline;
    }
  }
  /* Phones: tighter margins, a shorter drop zone, and full-width tap targets. */
  @media (max-width: 30rem) {
    main {
      margin: 1rem auto;
    }
    .drop {
      padding: 2rem 1rem;
    }
    .download {
      display: block;
      width: 100%;
      box-sizing: border-box;
      text-align: center;
      padding: 0.75rem 1rem;
    }
  }
  .download {
    display: inline-block;
    margin: 0.5rem 0;
    padding: 0.5rem 1rem;
    background: #2a6df4;
    color: white;
    border: none;
    border-radius: 6px;
    font: inherit;
    text-decoration: none;
    cursor: pointer;
  }
  .review-button {
    margin-left: 0.5rem;
    font: inherit;
  }
  .results {
    list-style: none;
    padding: 0;
  }
  .results > li {
    padding: 0.75rem 0;
    border-bottom: 1px solid #ddd;
  }
  .name {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .pending {
    color: #666;
  }
  .error {
    color: #b00020;
  }
  .warning {
    color: #8a5a00;
  }
</style>
