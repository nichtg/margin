<script lang="ts">
  // PROTOTYPE, throwaway: the tool at "/app", a workspace that fits a full-size Editor canvas. Phones get a read-only preview.
  // The empty state shows one of three rule set flows; "errors" shows a batch with every kind of failure.
  import { fade, fly, scale } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import Icon from './Icon.svelte';
  import MockPage from './MockPage.svelte';
  import BatchPanel from './BatchPanel.svelte';
  import FailurePanel, { type Failure } from './FailurePanel.svelte';
  import RuleSetChip from './RuleSetChip.svelte';
  import RuleSetMode from './RuleSetMode.svelte';
  import SetupEmpty from './SetupEmpty.svelte';

  interface Props {
    mode: 'empty' | 'rules' | 'tool' | 'errors';
    flow: 'A' | 'B' | 'C';
    menu?: boolean;
    zip?: boolean;
    ondrop: () => void;
    onhome: () => void;
    onedit: () => void;
    ondone: () => void;
  }
  let { mode, flow, menu = $bindable(false), zip = false, ondrop, onhome, onedit, ondone }: Props = $props();

  interface Paper {
    name: string;
    note: string;
    warn?: boolean;
    fail?: Failure;
  }
  const fixes: Record<Failure, { reason: string; fix: string }> = {
    none: { reason: 'No questions found', fix: 'Mark them in the Editor' },
    scan: { reason: 'Scanned, so no text to read', fix: 'Mark them in the Editor' },
    locked: { reason: 'Password-protected', fix: 'Remove its password' },
    damaged: { reason: 'File is damaged', fix: 'Download it again' },
  };

  const small: Paper[] = [
    { name: 'CS2040 AY23-24 Sem 1.pdf', note: '6 questions · 11 sub-parts' },
    { name: 'CS2040 AY22-23 Sem 2.pdf', note: '5 questions · 1 warning', warn: true },
    { name: 'Tutorial 04.pdf', note: '4 questions' },
    { name: 'Scanned midterm.pdf', note: '', fail: 'scan' },
  ];
  // A big end-of-term batch: 28 ready and a few of each failure.
  const courses = ['CS2040', 'MA1521', 'ST2334', 'CS2030', 'MA2001', 'CS1231', 'EE2026'];
  const terms = ['AY23-24 Sem 1', 'AY22-23 Sem 2', 'AY22-23 Sem 1', 'AY21-22 Sem 2'];
  const ready: Paper[] = courses.flatMap((c, i) =>
    terms.map((t, j) => ({
      name: `${c} ${t}.pdf`,
      note: (i + j) % 5 === 3 ? `${4 + ((i + j) % 4)} questions · 1 warning` : `${4 + ((i * 3 + j) % 5)} questions · ${6 + ((i + j * 2) % 9)} sub-parts`,
      warn: (i + j) % 5 === 3,
    })),
  );
  const failed: Paper[] = [
    { name: 'MA1521 Tutorial 09 (photos).pdf', note: '', fail: 'scan' },
    { name: 'Scanned midterm 2019.pdf', note: '', fail: 'scan' },
    { name: 'CS3230 practice set.pdf', note: '', fail: 'none' },
    { name: 'Lecture 7 exercises.pdf', note: '', fail: 'none' },
    { name: 'EE2026 AY20-21 final.pdf', note: '', fail: 'locked' },
    { name: 'ST2334 AY20-21 Sem 1.pdf', note: '', fail: 'damaged' },
  ];

  const files = $derived(mode === 'errors' ? [...failed, ...ready] : small);
  const bad = $derived(files.filter((f) => f.fail));
  const good = $derived(files.filter((f) => !f.fail));

  let active = $state(0);
  let selected = $state<number | null>(null);
  let zoom = $state(100);
  let split = $state(true);
  let tool = $state<'select' | 'move' | 'split'>('select');
  const current = $derived(files[active] ?? files[0]);

  // Each screen opens on its first paper; in "errors" that is a failure, so the failure panel shows.
  $effect(() => {
    void mode;
    active = 0;
    selected = null;
  });

  // Changing a batch setting rebuilds every worksheet; a short cue shows that it happened.
  let rebuilding = $state(false);
  let rebuildTimer: ReturnType<typeof setTimeout>;
  function rebuild() {
    rebuilding = true;
    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(() => (rebuilding = false), 1400);
  }

  // svelte-ignore state_referenced_locally
  let zipFailed = $state(zip);
  let zipBusy = $state(false);
  function download() {
    zipBusy = true;
    setTimeout(() => {
      zipBusy = false;
      zipFailed = true;
    }, 700);
  }
  function retry() {
    zipFailed = false;
  }

  function canvasClick(e: MouseEvent) {
    if (!(e.target as HTMLElement).closest('.q')) selected = null;
  }

  // Fakes a Batch running: each file finishes in turn after the drop.
  let done = $state(0);
  let processing = $state(false);
  function fakeDrop() {
    processing = true;
    done = 0;
    const tick = setInterval(() => {
      done++;
      if (done === small.length) {
        clearInterval(tick);
        setTimeout(() => {
          processing = false;
          ondrop();
        }, 500);
      }
    }, 450);
  }

  const empty = $derived(mode === 'empty' || mode === 'rules');
</script>

{#snippet row(f: Paper, i: number)}
  <li>
    <button class:on={active === i} class:failed={!!f.fail} aria-current={active === i} onclick={() => ((active = i), (selected = null))}>
      <span class="dot" class:warn={f.warn} class:bad={!!f.fail} role="img" aria-label={f.fail ? 'Error' : f.warn ? 'Ready, with a warning' : 'Ready'}></span>
      <span class="fname">{f.name}</span>
      {#if f.fail}
        <span class="note reason">{fixes[f.fail].reason}</span>
        {#if f.fail === 'none' || f.fail === 'scan'}
          <span class="fix wide-fix">{fixes[f.fail].fix}<Icon name="chevron-right" size={14} /></span>
          <span class="note phone-fix">Mark them on a tablet or computer</span>
        {:else}
          <span class="fix">{fixes[f.fail].fix}<Icon name="chevron-right" size={14} /></span>
        {/if}
      {:else}
        <span class="note">{f.note}</span>
      {/if}
    </button>
  </li>
{/snippet}

<div class="shell">
  <header class="bar">
    <button class="brand" onclick={onhome} aria-label="Margin home"><span class="mark" aria-hidden="true">M</span>Margin</button>
    {#if !empty}
      <div class="bar-chip"><RuleSetChip kind="bar" bind:open={menu} {onedit} /></div>
      <div class="actions" in:fade={{ duration: 200 }}>
        <button class="btn ghost small add" aria-label="Add PDFs"><Icon name="file-plus" size={18} /><span class="wide-only">Add PDFs</span></button>
        <button class="btn small dl-all" onclick={download} disabled={zipBusy}>
          <Icon name="download" size={18} /><span>Download {good.length}<span class="not-phone">&nbsp;worksheets</span></span>
        </button>
      </div>
    {/if}
  </header>

  {#if empty}
    {#if !processing}
      <SetupEmpty {flow} bind:menu ondrop={fakeDrop} {onedit} />
    {:else}
      <main class="empty">
        <div class="progress" in:scale={{ start: 0.97, duration: 240, easing: cubicOut }} role="status">
          <div class="ptitle"><span>Making worksheets</span><span class="muted">{done} of {small.length}</span></div>
          <div class="track"><div class="fill" style:width="{(done / small.length) * 100}%"></div></div>
          <ul>
            {#each small as f, i (f.name)}
              <li in:fly={{ y: 6, delay: i * 60, duration: 240, easing: cubicOut }}>
                <span class="dot {i < done ? (f.fail ? 'bad' : f.warn ? 'warn' : '') : i === done ? 'busy' : 'wait'}"></span>
                <span class="pname">{f.name}</span>
                <span class="muted pnote">{i < done ? (f.fail ? fixes[f.fail].reason : f.note) : i === done ? 'Working…' : 'Waiting'}</span>
              </li>
            {/each}
          </ul>
        </div>
      </main>
    {/if}
    {#if mode === 'rules' && flow === 'B'}
      <RuleSetMode layout="drawer" onclose={ondone} />
    {/if}
  {:else}
    <div class="work" in:fade={{ duration: 240 }}>
      <aside class="files" aria-label="Batch">
        <div class="bhead">
          <span class="label">Batch · {files.length} PDFs</span>
          <p class="counts">
            <span class="dot"></span>{good.length} ready
            {#if bad.length}<span class="sep" aria-hidden="true">·</span><span class="dot bad"></span>{bad.length} {bad.length === 1 ? 'error' : 'errors'}{/if}
          </p>
        </div>
        {#if bad.length}
          <div class="label group-label">Needs you</div>
          <ul>
            {#each bad as f (f.name)}{@render row(f, files.indexOf(f))}{/each}
          </ul>
          <div class="label group-label">Ready</div>
        {/if}
        <ul>
          {#each good as f (f.name)}{@render row(f, files.indexOf(f))}{/each}
        </ul>
      </aside>

      <section class="editor" aria-label="Editor">
        <div class="tools" role="toolbar" aria-label="Editor tools">
          <div class="seg" role="group" aria-label="Show">
            <button class="on" aria-pressed="true" disabled={!!current.fail}>Worksheet</button>
            <button aria-pressed="false">Source PDF</button>
          </div>
          <span class="divider edit-only"></span>
          <div class="edit-only toolset">
            <button class="tool" class:on={tool === 'select'} aria-pressed={tool === 'select'} title="Select a question" onclick={() => (tool = 'select')}>
              <Icon name="pointer" size={18} /><span class="sr-only">Select a question</span>
            </button>
            <button class="tool" class:on={tool === 'move'} aria-pressed={tool === 'move'} title="Move where a question starts or ends" onclick={() => (tool = 'move')}>
              <Icon name="move-v" size={18} /><span class="sr-only">Move where a question starts or ends</span>
            </button>
            <button class="tool" class:on={tool === 'split'} aria-pressed={tool === 'split'} title="Split here" onclick={() => (tool = 'split')}>
              <Icon name="scissors" size={18} /><span class="sr-only">Split here</span>
            </button>
          </div>
          <div class="grow"></div>
          <div class="zoomer edit-only">
            <button class="tool" onclick={() => (zoom = Math.max(50, zoom - 10))} aria-label="Zoom out"><Icon name="minus" size={18} /></button>
            <span class="zoom" aria-live="polite">{zoom}%</span>
            <button class="tool" onclick={() => (zoom = Math.min(200, zoom + 10))} aria-label="Zoom in"><Icon name="plus" size={18} /></button>
          </div>
          <span class="divider edit-only"></span>
          <button class="btn ghost small dl" aria-label="Download worksheet" title="Download worksheet" disabled={!!current.fail}>
            <Icon name="download" size={18} /><span class="dl-text">Download<span class="wide-only">&nbsp;worksheet</span></span>
          </button>
        </div>
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div class="canvas" onclick={canvasClick}>
          {#if current.fail}
            {#key current.name}
              <div in:fade={{ duration: 200 }} class="fail-wrap">
                <FailurePanel kind={current.fail} name={current.name} pages={current.fail === 'scan' ? 8 : 6} ready={good.length} />
              </div>
            {/key}
          {:else}
            <div class="rebuild-anchor" role="status">
              {#if rebuilding}
                <div class="rebuild" transition:fly={{ y: -6, duration: 180, easing: cubicOut }}>
                  <span class="spin"><Icon name="refresh" size={16} /></span>Rebuilding {good.length} worksheets…
                </div>
              {/if}
            </div>
            <div class="pages" class:dim={rebuilding} style:width="{zoom * 4.6}px">
              {#each [1, 4] as first, i (first)}
                <div in:fly={{ y: 12, delay: 120 + i * 80, duration: 320, easing: cubicOut }}>
                  <MockPage mode="worksheet" {first} {selected} onselect={(q) => (selected = q)} />
                </div>
              {/each}
            </div>
          {/if}
        </div>
        <div class="status">
          {#if current.fail}
            <span>{fixes[current.fail].reason} · {current.name}</span>
          {:else}
            <span>Page 1 of 4 · 6 questions · working space adds 3 pages</span>
          {/if}
          <span class="phone-only">Open Margin on a tablet or computer to use the Editor.</span>
        </div>
      </section>

      <aside class="inspector" class:batch-mode={selected === null} aria-label={selected ? 'Selected question' : 'This batch'}>
        {#key selected}
          <div in:fly={{ x: 8, duration: 200, easing: cubicOut }}>
            {#if selected}
              <div class="ihead">
                <button class="back" onclick={() => (selected = null)}><Icon name="arrow-left" size={16} />This batch</button>
                <span class="label">Selected</span>
                <h2>Question {selected}</h2>
              </div>
              <div class="group">
                <div class="row">
                  <span id="split-label">Split at sub-parts</span>
                  <button class="switch" class:on={split} role="switch" aria-checked={split} aria-labelledby="split-label" onclick={() => (split = !split)}><span></span></button>
                </div>
                <button class="btn ghost small full">Discard: not a question</button>
              </div>
              <div class="label pad">Warnings</div>
              <div class="callout"><Icon name="alert" size={16} /><span>Question 4 runs across a page break. Check where it ends.</span></div>
              <div class="label pad">Skipped label matches</div>
              <p class="muted inset">2 label matches were not treated as questions. <button class="link">Show them</button></p>
            {:else}
              <div class="ihead">
                <span class="label">Settings</span>
                <h2>This batch</h2>
                <p class="isub">Applies to all {good.length} worksheets. Changing a setting rebuilds them.</p>
              </div>
              <div class="group">
                <BatchPanel onchange={rebuild} />
              </div>
              <p class="hint-select"><Icon name="pointer" size={16} />Select a question on the page to adjust just that one.</p>
            {/if}
          </div>
        {/key}
      </aside>
    </div>
  {/if}

  {#if zipFailed}
    <div class="toast" role="alert" transition:fly={{ y: 16, duration: 240, easing: cubicOut }}>
      <span class="ticon"><Icon name="alert" size={18} /></span>
      <div class="tbody">
        <p class="ttitle">Couldn’t make the ZIP file</p>
        <p class="ttext">Your {good.length} worksheets are fine. Try again, or download them one at a time from the list.</p>
        <div class="tact">
          <button class="btn small" onclick={retry}><Icon name="refresh" size={16} />Try again</button>
          <button class="btn ghost small" onclick={() => (zipFailed = false)}>Dismiss</button>
        </div>
      </div>
    </div>
  {/if}
</div>

{#if mode === 'rules' && flow === 'A'}
  <div class="takeover"><RuleSetMode layout="full" onclose={ondone} /></div>
{/if}

<style>
  .shell {
    height: 100vh;
    height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 16px;
    height: 56px;
    padding: 0 16px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    box-shadow: var(--e1);
    position: relative;
    z-index: 2;
    flex: none;
  }
  .brand {
    display: flex;
    gap: 10px;
    align-items: center;
    height: 40px;
    padding: 0 8px 0 0;
    border: 0;
    border-radius: var(--radius-xs);
    background: none;
    color: var(--ink);
    font: 600 19px/1 var(--font-display);
    cursor: pointer;
  }
  .mark {
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    background: var(--accent);
    color: var(--accent-ink);
    border-radius: 8px;
    font-size: 15px;
    box-shadow: var(--e1);
  }
  .actions {
    display: flex;
    gap: 8px;
    margin-left: auto;
  }
  .grow {
    flex: 1;
  }
  .muted {
    color: var(--muted);
  }


  .progress {
    width: min(32rem, 100%);
    padding: 24px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--e3);
    box-sizing: border-box;
  }
  .ptitle {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font: 500 18px/1.3 var(--font-display);
    margin-bottom: 16px;
  }
  .ptitle .muted {
    font: 14px var(--font-ui);
    font-variant-numeric: tabular-nums;
  }
  .track {
    height: 6px;
    background: var(--sunken);
    border-radius: 999px;
    overflow: hidden;
    margin-bottom: 16px;
  }
  .fill {
    height: 100%;
    background: var(--accent);
    border-radius: inherit;
    transition: width 400ms var(--ease-out);
  }
  .progress ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 14px;
    line-height: 24px;
  }
  .progress li {
    display: grid;
    grid-template-columns: 8px minmax(0, 1fr) auto;
    gap: 12px;
    align-items: center;
  }
  .pname {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Workspace. */
  .work {
    flex: 1;
    display: grid;
    grid-template-columns: 264px minmax(0, 1fr) 280px;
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
  .files ul {
    list-style: none;
    margin: 0;
    padding: 0 8px 16px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .files li button {
    width: 100%;
    display: grid;
    grid-template-columns: 8px minmax(0, 1fr);
    column-gap: 12px;
    row-gap: 2px;
    text-align: left;
    padding: 8px 12px 8px 16px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--ink);
    font: 14px/20px var(--font-ui);
    cursor: pointer;
    transition: background-color var(--fast);
  }
  .files li button:hover {
    background: var(--sunken);
  }
  .files li button.on {
    background: var(--raised);
    box-shadow:
      var(--e1),
      0 0 0 1px var(--line);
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
    line-height: 16px;
    color: var(--muted);
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--ok);
    transition: background-color var(--base);
  }
  .files .dot {
    align-self: center;
    grid-row: 1;
  }
  .dot.warn {
    background: var(--warn);
  }
  .dot.bad {
    background: var(--danger);
  }
  .dot.wait {
    background: var(--line-strong);
  }
  .dot.busy {
    background: var(--control);
    animation: pulse 900ms ease-in-out infinite;
  }
  @keyframes pulse {
    50% {
      opacity: 0.35;
    }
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
    height: 52px;
    padding: 0 12px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    flex: none;
    min-width: 0;
    overflow: hidden;
  }
  .seg {
    display: flex;
    padding: 3px;
    background: var(--sunken);
    border-radius: var(--radius-sm);
  }
  .seg button {
    height: 30px;
    border: 0;
    padding: 0 12px;
    background: transparent;
    color: var(--muted);
    font: 500 13px/1 var(--font-ui);
    white-space: nowrap;
    border-radius: 7px;
    cursor: pointer;
    transition: color var(--fast);
  }
  .seg button:hover {
    color: var(--ink);
  }
  .seg button.on {
    background: var(--raised);
    color: var(--ink);
    box-shadow: var(--e1);
  }
  .toolset {
    display: flex;
    gap: 2px;
  }
  .tool {
    width: 36px;
    height: 36px;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--ink);
    cursor: pointer;
    transition: background-color var(--fast);
  }
  .tool:hover {
    background: var(--sunken);
  }
  .tool:active {
    background: var(--line);
  }
  .tool.on {
    background: var(--accent-soft);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 25%, transparent);
  }
  .zoomer {
    display: flex;
    align-items: center;
  }
  .divider {
    width: 1px;
    height: 20px;
    background: var(--line);
    margin: 0 8px;
    flex: none;
  }
  .zoom {
    font-size: 13px;
    width: 44px;
    text-align: center;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .canvas {
    flex: 1;
    overflow: auto;
    padding: 32px;
  }
  .pages {
    margin: 0 auto;
    max-width: 100%;
    display: flex;
    flex-direction: column;
    gap: 24px;
    transition: width var(--base) var(--ease-out);
  }
  .status {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 0 16px;
    height: 32px;
    align-items: center;
    font-size: 12px;
    color: var(--muted);
    border-top: 1px solid var(--line);
    background: var(--surface);
    flex: none;
  }
  .phone-only {
    display: none;
  }

  .ihead {
    padding: 16px 16px 16px;
    border-bottom: 1px solid var(--line);
    margin-bottom: 16px;
  }
  .ihead h2 {
    font: 500 22px/1.2 var(--font-display);
    margin: 4px 0 0;
  }
  .group {
    padding: 0 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 14px;
  }
  .switch {
    width: 36px;
    height: 20px;
    padding: 2px;
    border: 0;
    border-radius: 999px;
    background: var(--control);
    cursor: pointer;
    transition: background-color var(--base);
  }
  .switch span {
    display: block;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--paper);
    box-shadow: 0 1px 2px rgb(0 0 0 / 0.25);
    transition: transform var(--base) var(--ease-out);
  }
  .switch.on {
    background: var(--accent);
  }
  .switch.on span {
    transform: translateX(16px);
  }
  .full {
    width: 100%;
  }
  .callout {
    display: flex;
    gap: 8px;
    margin: 0 16px 8px;
    padding: 12px;
    background: var(--warn-soft);
    color: var(--warn-ink);
    border: 1px solid color-mix(in srgb, var(--warn) 22%, transparent);
    border-radius: var(--radius-sm);
    font-size: 13px;
    line-height: 20px;
  }
  .callout :global(.icon) {
    margin-top: 2px;
  }
  .inset {
    padding: 0 16px;
    margin: 0;
    font-size: 14px;
    line-height: 1.5;
  }
  .link {
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    font-weight: 500;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: var(--line-strong);
    cursor: pointer;
    border-radius: 2px;
  }
  .link:hover {
    text-decoration-color: currentColor;
  }

  /* Tablet: narrower side panels. */
  @media (max-width: 75rem) {
    .work {
      grid-template-columns: 232px minmax(0, 1fr) 248px;
    }
    .wide-only {
      display: none;
    }
    .canvas {
      padding: 24px;
    }
  }
  @media (max-width: 64rem) and (min-width: 40.01rem) {
    .add,
    .dl {
      width: 36px;
      padding: 0;
    }
    .dl-text {
      display: none;
    }
  }

  /* Phone: drop, results, download and a read-only preview (Q12). */
  @media (max-width: 40rem) {
    .bar {
      flex-wrap: wrap;
      height: auto;
      padding: 8px 16px;
      row-gap: 8px;
    }
    .brand {
      height: 44px;
    }
    .add {
      width: 44px;
      padding: 0;
    }
    .progress li {
      grid-template-columns: 8px minmax(0, 1fr);
      row-gap: 0;
    }
    .pnote {
      grid-column: 2;
      font-size: 13px;
      line-height: 20px;
    }
    .work {
      display: flex;
      flex-direction: column;
      overflow: auto;
    }
    .files {
      overflow: visible;
      border-right: 0;
      border-bottom: 1px solid var(--line);
    }
    .files li button {
      min-height: 56px;
    }
    .inspector,
    .edit-only {
      display: none;
    }
    .editor {
      flex: none;
    }
    .tools {
      height: 60px;
      justify-content: space-between;
    }
    .seg button {
      height: 44px;
    }
    .canvas {
      overflow: visible;
      padding: 16px;
    }
    .status {
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
      height: auto;
      padding: 12px 16px;
    }
    .status .phone-only {
      display: block;
      color: var(--ink);
    }
  }
  .bar-chip {
    min-width: 0;
  }
  .takeover {
    position: fixed;
    inset: 0;
    z-index: 40;
    background: var(--bg) var(--grain);
  }
  .empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 32px 24px 64px;
  }
  .not-phone {
    display: inline;
  }

  /* Batch list header and groups. */
  .bhead {
    padding: 16px 16px 12px 24px;
    border-bottom: 1px solid var(--line);
    margin-bottom: 8px;
  }
  .counts {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 6px 0 0;
    font: 500 15px/20px var(--font-ui);
  }
  .counts .sep {
    color: var(--muted);
  }
  .group-label {
    padding: 12px 16px 6px 24px;
  }
  .files li button.failed .fname {
    color: var(--ink);
  }
  .reason {
    color: var(--danger);
  }
  .fix {
    grid-column: 2;
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    margin-top: 2px;
    font-size: 13px;
    line-height: 18px;
    font-weight: 500;
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
  }
  .phone-fix {
    display: none;
  }
  .files li button:hover .fix {
    text-decoration-color: currentColor;
  }

  /* Failure panel and rebuild cue on the canvas. */
  .canvas {
    position: relative;
  }
  .fail-wrap {
    height: 100%;
  }
  .pages.dim {
    opacity: 0.5;
    filter: saturate(0.6);
  }
  .pages {
    transition:
      width var(--base) var(--ease-out),
      opacity var(--base);
  }
  .rebuild-anchor {
    position: sticky;
    top: 0;
    z-index: 3;
    height: 0;
    display: flex;
    justify-content: center;
  }
  .rebuild {
    flex: none;
    margin-top: -18px;
    display: flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    padding: 0 14px 0 12px;
    border-radius: 999px;
    background: var(--accent);
    color: var(--accent-ink);
    font: 500 13px/1 var(--font-ui);
    box-shadow: var(--e2);
  }
  .spin {
    display: grid;
    animation: spin 900ms linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* Inspector: this batch, or the selected question. */
  .isub {
    margin: 8px 0 0;
    font-size: 13px;
    line-height: 19px;
    color: var(--muted);
  }
  .back {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    margin: -6px 0 8px -8px;
    padding: 0 10px 0 8px;
    border: 0;
    border-radius: var(--radius-xs);
    background: transparent;
    color: var(--muted);
    font: 500 13px/1 var(--font-ui);
    cursor: pointer;
  }
  .back:hover {
    background: var(--sunken);
    color: var(--ink);
  }
  .ihead .label {
    display: block;
  }
  .hint-select {
    display: flex;
    gap: 8px;
    margin: 8px 16px 16px;
    padding: 12px;
    border: 1px dashed var(--line-strong);
    border-radius: var(--radius-sm);
    font-size: 13px;
    line-height: 19px;
    color: var(--muted);
  }
  .hint-select :global(.icon) {
    flex: none;
    margin-top: 1px;
  }

  /* ZIP failure toast. */
  .toast {
    position: fixed;
    right: 24px;
    bottom: 24px;
    z-index: 50;
    display: flex;
    gap: 12px;
    width: min(24rem, calc(100vw - 32px));
    padding: 16px 16px 16px 14px;
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--e3);
    box-sizing: border-box;
  }
  .ticon {
    flex: none;
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--warn-soft);
    color: var(--warn-ink);
  }
  .ttitle {
    margin: 4px 0 4px;
    font: 600 15px/20px var(--font-ui);
  }
  .ttext {
    margin: 0 0 12px;
    font-size: 14px;
    line-height: 20px;
    color: var(--muted);
  }
  .tact {
    display: flex;
    gap: 8px;
  }

  @media (max-width: 40rem) {
    .not-phone {
      display: none;
    }
    .bar-chip {
      order: 3;
      flex: 1 1 100%;
    }
    .bhead {
      padding-left: 16px;
    }
    .wide-fix {
      display: none;
    }
    .phone-fix {
      display: block;
    }
    .group-label {
      padding-left: 16px;
    }
    .inspector.batch-mode {
      display: block;
      flex: none;
      overflow: visible;
      border-left: 0;
      border-top: 1px solid var(--line);
    }
    .hint-select {
      display: none;
    }
    .toast {
      left: 16px;
      right: 16px;
      bottom: 16px;
      width: auto;
    }
  }
</style>
