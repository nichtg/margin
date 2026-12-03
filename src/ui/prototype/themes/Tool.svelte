<script lang="ts">
  // PROTOTYPE, throwaway: the tool at "/app", laid out as a workspace so a full-size PDF editor fits.
  import MockPage from './MockPage.svelte';

  let { empty, ondrop, onhome }: { empty: boolean; ondrop: () => void; onhome: () => void } = $props();

  const files = [
    { name: 'CS2040 AY23-24 Sem 1.pdf', status: 'ok', note: '6 Questions · 11 Sub-parts' },
    { name: 'CS2040 AY22-23 Sem 2.pdf', status: 'warn', note: '5 Questions · 1 warning' },
    { name: 'Tutorial 04.pdf', status: 'ok', note: '4 Questions' },
    { name: 'Scanned midterm.pdf', status: 'bad', note: 'Unreadable PDF: no text found' },
  ];
  let active = $state(0);
  let selected = $state<number | null>(3);
  let zoom = $state(100);
  let split = $state(true);
</script>

<div class="shell">
  <header class="bar">
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="brand" onclick={onhome}><span class="mark">M</span> Margin</div>
    <button class="chip">
      <span class="label">Rule Set</span>
      <span>NUS Past Year (Question N)</span>
      <span class="caret">▾</span>
    </button>
    <div class="grow"></div>
    {#if !empty}
      <button class="btn ghost small">+ Add PDFs</button>
      <button class="btn small">Download all · 3 Worksheets</button>
    {/if}
  </header>

  {#if empty}
    <main class="empty">
      <button class="drop" onclick={ondrop}>
        <span class="icon">⇣</span>
        <span class="big">Drop past-year papers here</span>
        <span class="small">or click to choose PDFs · up to 100 at once</span>
      </button>
      <p class="private">🔒 Processed in your browser. Your PDFs never leave this device.</p>
      <details class="settings">
        <summary class="label">Worksheet settings</summary>
        <p>Working Space: Lines · Medium · Split Sub-parts in structured Questions</p>
      </details>
    </main>
  {:else}
    <div class="work">
      <aside class="files">
        <div class="label pad">Batch · 4 PDFs</div>
        <ul>
          {#each files as f, i (f.name)}
            <li>
              <button class:on={active === i} onclick={() => (active = i)}>
                <span class="dot {f.status}"></span>
                <span class="fname">{f.name}</span>
                <span class="note">{f.note}</span>
              </button>
            </li>
          {/each}
        </ul>
      </aside>

      <section class="editor">
        <div class="tools">
          <div class="seg">
            <button class="on">Worksheet</button>
            <button>Source PDF</button>
          </div>
          <span class="divider"></span>
          <button class="tool" title="Select">↖</button>
          <button class="tool" title="Split here">✂</button>
          <button class="tool" title="Resize Working Space">↕</button>
          <button class="tool" title="Annotate">✎</button>
          <div class="grow"></div>
          <button class="tool" onclick={() => (zoom = Math.max(50, zoom - 10))}>−</button>
          <span class="zoom">{zoom}%</span>
          <button class="tool" onclick={() => (zoom = Math.min(200, zoom + 10))}>+</button>
          <span class="divider"></span>
          <button class="btn small">Download Worksheet</button>
        </div>
        <div class="canvas">
          <div class="pages" style:width="{zoom * 4.6}px">
            <MockPage mode="worksheet" {selected} onselect={(q) => (selected = q)} />
            <MockPage mode="worksheet" first={4} {selected} onselect={(q) => (selected = q)} />
          </div>
        </div>
        <div class="status">Page 1 of 4 · 6 Questions · Working Space adds 3 pages</div>
      </section>

      <aside class="inspector">
        {#if selected}
          <div class="label pad">Question {selected}</div>
          <div class="group">
            <label class="row">
              <span>Split at Sub-parts</span>
              <input type="checkbox" bind:checked={split} />
            </label>
            <label class="row col">
              <span>Working Space</span>
              <input type="range" min="1" max="5" value="3" />
            </label>
            <button class="btn ghost small full">Not a Question: discard</button>
          </div>
          <div class="label pad">Warnings</div>
          <div class="warn">Question 4 runs across a page break. Check its Working Space.</div>
          <div class="label pad">Label matches skipped</div>
          <p class="muted">2 matches not treated as Questions. <a href="#top">Show</a></p>
        {:else}
          <p class="muted pad">Select a Question on the page to adjust it.</p>
        {/if}
      </aside>
    </div>
  {/if}
</div>

<style>
  .shell {
    height: 100vh;
    display: flex;
    flex-direction: column;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 16px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
  }
  .brand {
    font: var(--display-weight) 18px var(--font-display);
    display: flex;
    gap: 8px;
    align-items: center;
    cursor: pointer;
    margin-right: 12px;
  }
  .mark {
    width: 26px;
    height: 26px;
    display: grid;
    place-items: center;
    background: var(--accent);
    color: var(--accent-ink);
    border-radius: var(--radius-sm);
    font-size: 15px;
  }
  .chip {
    display: flex;
    gap: 8px;
    align-items: center;
    padding: 6px 12px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: var(--bg);
    color: var(--ink);
    font: 14px var(--font-ui);
    cursor: pointer;
  }
  .caret {
    color: var(--muted);
  }
  .grow {
    flex: 1;
  }
  .empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 20px;
    padding: 32px;
  }
  .drop {
    width: min(40rem, 100%);
    padding: 72px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    border: 2px dashed var(--line-strong);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--ink);
    cursor: pointer;
    font-family: var(--font-ui);
  }
  .drop:hover {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .icon {
    font-size: 32px;
    color: var(--accent);
  }
  .big {
    font: var(--display-weight) 22px var(--font-display);
  }
  .small,
  .private,
  .muted {
    color: var(--muted);
    font-size: 14px;
  }
  .settings {
    width: min(40rem, 100%);
    color: var(--muted);
    font-size: 14px;
  }
  .settings summary {
    cursor: pointer;
  }
  .work {
    flex: 1;
    display: grid;
    grid-template-columns: 260px 1fr 280px;
    min-height: 0;
  }
  .files,
  .inspector {
    background: var(--surface);
    overflow: auto;
  }
  .files {
    border-right: 1px solid var(--line);
  }
  .inspector {
    border-left: 1px solid var(--line);
  }
  .pad {
    padding: 16px 16px 8px;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0 8px;
  }
  li button {
    width: 100%;
    display: grid;
    grid-template-columns: 10px 1fr;
    column-gap: 10px;
    text-align: left;
    padding: 10px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--ink);
    font: 14px var(--font-ui);
    cursor: pointer;
  }
  li button.on {
    background: var(--accent-soft);
  }
  .fname {
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .note {
    grid-column: 2;
    font-size: 12px;
    color: var(--muted);
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    margin-top: 5px;
    background: #2e7d4f;
  }
  .dot.warn {
    background: #c98a00;
  }
  .dot.bad {
    background: var(--danger);
  }
  .editor {
    display: flex;
    flex-direction: column;
    min-width: 0;
    background: var(--sunken);
  }
  .tools {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 8px 12px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
  }
  .seg {
    display: flex;
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    overflow: hidden;
  }
  .seg button {
    border: 0;
    padding: 6px 12px;
    background: transparent;
    color: var(--muted);
    font: 13px var(--font-ui);
    cursor: pointer;
  }
  .seg button.on {
    background: var(--accent);
    color: var(--accent-ink);
  }
  .tool {
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--ink);
    font-size: 16px;
    cursor: pointer;
  }
  .tool:hover {
    background: var(--accent-soft);
  }
  .divider {
    width: 1px;
    height: 20px;
    background: var(--line);
    margin: 0 8px;
  }
  .zoom {
    font-size: 13px;
    width: 44px;
    text-align: center;
    color: var(--muted);
  }
  .canvas {
    flex: 1;
    overflow: auto;
    padding: 32px;
  }
  .pages {
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  .status {
    padding: 6px 16px;
    font-size: 12px;
    color: var(--muted);
    border-top: 1px solid var(--line);
    background: var(--surface);
  }
  .group {
    padding: 0 16px 8px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 14px;
  }
  .row.col {
    flex-direction: column;
    align-items: stretch;
    gap: 6px;
  }
  input {
    accent-color: var(--accent);
  }
  .full {
    justify-content: center;
  }
  .warn {
    margin: 0 16px;
    padding: 10px 12px;
    background: var(--warn-soft);
    color: var(--warn);
    border-radius: var(--radius-sm);
    font-size: 13px;
    line-height: 1.4;
  }
  .inspector p.muted {
    padding: 0 16px;
    margin: 0;
  }
  a {
    color: var(--accent);
  }

  /* Theme B: rules instead of fills, status as text marks rather than coloured dots. */
  :global(:root[data-theme='B']) .bar {
    border-bottom: 1px solid var(--ink);
  }
  :global(:root[data-theme='B']) li button.on {
    background: transparent;
    box-shadow: inset 2px 0 0 var(--ink);
    font-style: italic;
  }
  :global(:root[data-theme='B']) .dot {
    background: var(--ink);
  }
  :global(:root[data-theme='B']) .dot.warn {
    background: transparent;
    border: 1px solid var(--ink);
  }
  :global(:root[data-theme='B']) .dot.bad {
    background: transparent;
    border: 1px dashed var(--ink);
  }
  :global(:root[data-theme='B']) .warn {
    border-left: 2px solid var(--ink);
  }
  :global(:root[data-theme='B']) .chip {
    border-radius: 0;
    background: transparent;
  }

  @media (max-width: 60rem) {
    .work {
      grid-template-columns: 1fr;
    }
    .files,
    .inspector {
      display: none;
    }
  }
</style>
