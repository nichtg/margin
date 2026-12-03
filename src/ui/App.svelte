<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Plan } from '../engine';
  import type { PdfTextPage } from '../pdf/readPdfText';
  import { optionsFrom, starterRuleSets } from '../ruleSets/starters';
  import { EngineClient } from '../worker/engineClient';

  const engine = new EngineClient();

  let ruleSetIndex = $state(0);
  let dragging = $state(false);
  let busy = $state(false);
  let error = $state('');
  let fileName = $state('');
  let plan = $state<Plan | null>(null);
  let downloadUrl = $state('');
  let textPages = $state<PdfTextPage[]>([]);

  async function process(file: File) {
    reset();
    busy = true;
    fileName = file.name;
    try {
      // Source PDF bytes stay in memory only; nothing is written to storage.
      const bytes = new Uint8Array(await file.arrayBuffer());
      textPages = await engine.readText(bytes);
      const ruleSet = starterRuleSets[ruleSetIndex];
      const result = await engine.build(bytes, ruleSet, optionsFrom(ruleSet));
      plan = result.plan;
      if (result.worksheetPdf) {
        const blob = new Blob([result.worksheetPdf as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
        downloadUrl = URL.createObjectURL(blob);
      }
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      busy = false;
    }
  }

  function reset() {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = '';
    plan = null;
    error = '';
    textPages = [];
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    dragging = false;
    const file = event.dataTransfer?.files[0];
    if (file) process(file);
  }

  function onPick(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (file) process(file);
    input.value = '';
  }

  onDestroy(() => {
    reset();
    engine.terminate();
  });
</script>

<main>
  <h1>Margin</h1>
  <p>Drop a PDF. It is processed on this device and never uploaded.</p>

  <label class="rule-set">
    Rule Set
    <select bind:value={ruleSetIndex} disabled={busy}>
      {#each starterRuleSets as ruleSet, i (ruleSet.name)}
        <option value={i} title={ruleSet.description}>{ruleSet.name}</option>
      {/each}
    </select>
  </label>

  <label
    class="drop"
    class:dragging
    ondragover={(e) => {
      e.preventDefault();
      dragging = true;
    }}
    ondragleave={() => (dragging = false)}
    ondrop={onDrop}
  >
    <input type="file" accept="application/pdf,.pdf" onchange={onPick} />
    <span>{busy ? 'Processing...' : 'Drop a PDF here, or click to choose one'}</span>
  </label>

  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}

  {#if plan}
    {#if plan.status === 'ok'}
      <p>
        Found {plan.questions.length} Question(s):
        {plan.questions.map((q) => q.labelText).join(', ')}.
      </p>
    {:else}
      <p class="error" role="alert">{plan.message ?? plan.status}</p>
    {/if}
    {#if plan.rejectedCandidates.length}
      <details>
        <summary>{plan.rejectedCandidates.length} label match(es) not treated as Questions</summary>
        <ul>
          {#each plan.rejectedCandidates as c, i (i)}
            <li>Page {c.page}: "{c.lineText}" ({c.reason.replaceAll('-', ' ')})</li>
          {/each}
        </ul>
      </details>
    {/if}
  {/if}

  {#if downloadUrl}
    <a class="download" href={downloadUrl} download={fileName}>Download Worksheet</a>
  {/if}

  {#if textPages.length}
    <details>
      <summary>Debug: text items read by pdf.js</summary>
      {#each textPages as page (page.pageNumber)}
        <h3>Page {page.pageNumber} ({page.width} x {page.height} pt)</h3>
        <table>
          <thead><tr><th>x</th><th>y</th><th>size</th><th>text</th></tr></thead>
          <tbody>
            {#each page.items as item, i (i)}
              <tr><td>{item.x}</td><td>{item.y}</td><td>{item.size}</td><td>{item.text}</td></tr>
            {/each}
          </tbody>
        </table>
      {/each}
    </details>
  {/if}
</main>

<style>
  main {
    max-width: 48rem;
    margin: 2rem auto;
    padding: 0 1rem;
  }
  .rule-set {
    display: block;
    margin-bottom: 1rem;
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
  .drop input {
    display: none;
  }
  .download {
    display: inline-block;
    margin: 1rem 0;
    padding: 0.5rem 1rem;
    background: #2a6df4;
    color: white;
    border-radius: 6px;
    text-decoration: none;
  }
  .error {
    color: #b00020;
  }
  table {
    font-size: 0.85rem;
    border-collapse: collapse;
  }
  td,
  th {
    padding: 0.1rem 0.5rem;
    text-align: left;
  }
</style>
