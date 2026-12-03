<script lang="ts">
  // PROTOTYPE, throwaway: the tool at "/app", a workspace that fits a full-size Editor canvas. Phones get a read-only preview.
  // The empty state shows one of three rule set flows; "errors" shows a batch with every kind of failure.
  import { fade, fly, scale } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { ms } from './reveal';
  import Icon from './Icon.svelte';
  import MockPage from './MockPage.svelte';
  import BatchPanel from './BatchPanel.svelte';
  import FailurePanel, { type Failure } from './FailurePanel.svelte';
  import FileName from './FileName.svelte';
  import RuleSetChip from './RuleSetChip.svelte';
  import RuleSetMode from './RuleSetMode.svelte';
  import SetupEmpty from './SetupEmpty.svelte';
  import { tooltip } from './tooltip';

  interface Props {
    mode: 'empty' | 'rules' | 'tool' | 'errors';
    flow: 'A' | 'B' | 'C';
    menu?: boolean;
    zip?: boolean;
    hold?: boolean;
    ondrop: () => void;
    onhome: () => void;
    onedit: () => void;
    ondone: () => void;
  }
  let { mode, flow, menu = $bindable(false), zip = false, hold = false, ondrop, onhome, onedit, ondone }: Props = $props();

  interface Paper {
    name: string;
    note: string;
    warn?: boolean;
    fail?: Failure;
  }
  const fixes: Record<Failure, { reason: string; fix: string }> = {
    none: { reason: 'No questions found', fix: 'Mark them in the Editor' },
    scan: { reason: 'Scanned, so no text to read', fix: 'Mark them in the Editor' },
    // The row names the same next step as the card's button, so the two never disagree.
    locked: { reason: 'Password-protected', fix: 'Add the unlocked copy' },
    damaged: { reason: 'File is damaged', fix: 'Add a new copy' },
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
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  // What the download button skips, said in visible text (tooltips never show on touch), and tied to the button by aria-describedby.
  const skips = $derived(
    bad.every((f) => f.fail === 'none' || f.fail === 'scan')
      ? `Download skips ${plural(bad.length, 'paper', 'papers')} until ${bad.length === 1 ? 'its' : 'their'} questions are marked.`
      : `Download skips ${plural(bad.length, 'paper', 'papers')} until ${bad.length === 1 ? 'it is' : 'each one is'} fixed.`,
  );

  let active = $state(0);
  let selected = $state<number | null>(null);
  let zoom = $state(100);
  let split = $state(true);
  let tool = $state<'select' | 'move' | 'split'>('select');
  const current = $derived(files[active] ?? files[0]);
  // Why the Editor's tools are off while a failure card fills the canvas. Said inline, since tooltips don't show on touch.
  const offReason = $derived(
    current.fail === 'none' || current.fail === 'scan'
      ? 'Editor tools and download turn on once questions are marked'
      : 'Nothing to edit until Margin can open this file',
  );

  // MockPage shows questions 1 to 3 on its first page and 4 to 6 on its second; 2 and 5 have no sub-parts.
  const hasParts = (q: number) => q % 3 !== 2;
  const warnings: Record<number, string> = { 4: 'Question 4 runs across a page break. Check where it ends.' };

  // Each screen opens on its first paper; in "errors" that is a failure, so the failure panel shows.
  $effect(() => {
    void mode;
    active = 0;
    selected = null;
  });

  // Changing a batch setting rebuilds every worksheet. Download waits until the rebuild ends, and the panel says so.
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
  let zipH = $state(0);
  function download() {
    if (rebuilding || zipBusy) return;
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

  // The status bar names the page in view (the one across the middle of the scroller), or the selected question and its page.
  // The canvas scrolls on tablet and desktop; on phones the whole work area does.
  const PAGES = 2;
  let viewPage = $state(1);
  function track(e: Event) {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const line = Math.max(box.top, 0) + Math.min(box.height, innerHeight) / 2;
    let n = 1;
    document.querySelectorAll('.pages > div').forEach((p, i) => {
      if (p.getBoundingClientRect().top <= line) n = i + 1;
    });
    viewPage = n;
  }
  const pageOf = (q: number) => (q <= 3 ? 1 : 2);
  $effect(() => {
    void active;
    viewPage = 1;
  });

  // Fakes a Batch running: each file finishes in turn after the drop. With "hold" it stops halfway, for screenshots.
  let done = $state(0);
  let processing = $state(false);
  function fakeDrop() {
    processing = true;
    done = 0;
    const tick = setInterval(() => {
      if (hold && done === 2) return clearInterval(tick);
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

  const tools = [
    { k: 'select', icon: 'pointer', text: 'Select a question', keys: 'V' },
    { k: 'move', icon: 'move-v', text: 'Move where a question starts or ends', keys: 'M' },
    { k: 'split', icon: 'scissors', text: 'Split here', keys: 'S' },
  ] as const;

  // Editor shortcuts, ignored while typing or when a dialog is open.
  function onKey(e: KeyboardEvent) {
    if (empty || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return;
    const k = e.key.toLowerCase();
    if (k === 'escape' && selected !== null && !menu) selected = null;
    const hit = tools.find((t) => t.keys.toLowerCase() === k);
    if (hit) tool = hit.k;
    else if (k === '-') zoom = Math.max(50, zoom - 10);
    else if (k === '+' || k === '=') zoom = Math.min(200, zoom + 10);
  }
</script>

<svelte:window onkeydown={onKey} />

{#snippet row(f: Paper, i: number)}
  <li>
    <button class:on={active === i} class:failed={!!f.fail} aria-current={active === i} onclick={() => ((active = i), (selected = null))}>
      <span class="dot" class:warn={f.warn} class:bad={!!f.fail} role="img" aria-label={f.fail ? 'Error' : f.warn ? 'Ready, with a warning' : 'Ready'}></span>
      <span class="fname"><FileName name={f.name} /></span>
      {#if f.fail}
        <span class="note reason">{fixes[f.fail].reason}</span>
        <span class="fix">{fixes[f.fail].fix}<Icon name="chevron-right" size={14} /></span>
      {:else}
        <span class="note">{f.note}</span>
      {/if}
    </button>
  </li>
{/snippet}

{#snippet counts()}
  <p class="counts">
    <span class="dot"></span>{good.length} ready
    {#if bad.length}<span class="sep" aria-hidden="true">·</span><span class="dot bad"></span>{plural(bad.length, 'error', 'errors')}{/if}
  </p>
{/snippet}

<div class="shell">
  <header class="bar">
    <button class="brand" onclick={onhome} aria-label="Margin home"><span class="mark" aria-hidden="true">M</span>Margin</button>
    {#if !empty || processing}
      <div class="bar-chip"><RuleSetChip kind="bar" bind:open={menu} {onedit} /></div>
      <div class="actions" in:fade={{ duration: ms(200) }}>
        <button class="btn ghost small add" aria-label="Add PDFs" use:tooltip={{ text: 'Add PDFs to this batch' }}>
          <Icon name="file-plus" size={18} /><span class="wide-only">Add PDFs</span>
        </button>
        <!-- No tooltip: every reason it is off, and what it skips, is visible text it points to with aria-describedby. -->
        {#if processing}
          <button class="btn small dl-all" aria-disabled="true" aria-describedby="dl-why">
            <Icon name="download" size={18} /><span>Download</span>
          </button>
        {:else}
          <button
            class="btn small dl-all"
            onclick={download}
            aria-disabled={rebuilding || zipBusy}
            aria-describedby={rebuilding ? 'rebuild-why' : bad.length ? 'skip-why' : undefined}
          >
            <Icon name="download" size={18} />
            {#if bad.length}
              <span>Download {good.length} of {files.length}</span>
            {:else}
              <span>Download {good.length}<span class="not-phone">&nbsp;worksheets</span></span>
            {/if}
          </button>
        {/if}
      </div>
    {/if}
  </header>

  {#if empty}
    {#if !processing}
      <SetupEmpty {flow} bind:menu ondrop={fakeDrop} {onedit} />
    {:else}
      <main class="empty">
        <div class="progress" in:scale={{ start: 0.97, duration: ms(240), easing: cubicOut }} role="status">
          <div class="ptitle"><span>Making worksheets</span><span class="muted">{done} of {small.length}</span></div>
          <div class="track" role="progressbar" aria-label="Papers done" aria-valuemin={0} aria-valuemax={small.length} aria-valuenow={done}>
            <div class="fill" style:transform="scaleX({done / small.length})"></div>
          </div>
          <ul>
            {#each small as f, i (f.name)}
              <li in:fly={{ y: 6, delay: ms(i * 60), duration: ms(240), easing: cubicOut }}>
                <span class="dot {i < done ? (f.fail ? 'bad' : f.warn ? 'warn' : '') : i === done ? 'busy' : 'wait'}"></span>
                <span class="pname"><FileName name={f.name} /></span>
                <span class="pnote" class:muted={i >= done || !f.fail} class:reason={i < done && !!f.fail}>
                  {i < done ? (f.fail ? fixes[f.fail].reason : f.note) : i === done ? 'Working…' : 'Waiting'}
                </span>
              </li>
            {/each}
          </ul>
          <p class="pwhy" id="dl-why">Download turns on when all {small.length} papers are done.</p>
        </div>
      </main>
    {/if}
    {#if mode === 'rules' && flow === 'B'}
      <RuleSetMode layout="drawer" onclose={ondone} />
    {/if}
  {:else}
    <div class="work" in:fade={{ duration: ms(240) }} onscroll={track} style:--zip-pad="{zipFailed ? zipH + 16 : 0}px">
      <aside class="files" aria-label="Batch">
        <div class="band">
          <h2 class="band-title">Batch</h2>
          {@render counts()}
        </div>
        {#if bad.length}
          <div class="label group-label">Needs you</div>
          <p class="skip" id="skip-why">{skips}</p>
          <ul>
            {#each bad as f (f.name)}{@render row(f, files.indexOf(f))}{/each}
          </ul>
          <div class="label group-label">Ready</div>
        {/if}
        <ul>
          {#each good as f (f.name)}{@render row(f, files.indexOf(f))}{/each}
        </ul>
      </aside>

      <!-- Phones: the batch list folds into one file picker, so the chosen paper sits right under it. -->
      <div class="picker">
        <div class="pk-head">
          <span class="label">Batch · {files.length} PDFs</span>
          {@render counts()}
        </div>
        <label class="pk" class:failed={!!current.fail}>
          <span class="dot" class:warn={current.warn} class:bad={!!current.fail}></span>
          <span class="pk-text">
            <span class="pk-name"><FileName name={current.name} /></span>
            <span class="pk-note" class:reason={!!current.fail} class:busy={rebuilding && !current.fail}>
              {current.fail ? fixes[current.fail].reason : rebuilding ? 'Rebuilding · download waits until it’s done' : current.note}
            </span>
          </span>
          <span class="pk-pos">{active + 1} of {files.length}</span>
          <Icon name="chevron-down" size={18} />
          <select aria-label="Paper" bind:value={active} onchange={() => (selected = null)}>
            {#if bad.length}
              <optgroup label="Needs you">
                {#each bad as f (f.name)}<option value={files.indexOf(f)}>{f.name} · {f.fail ? fixes[f.fail].reason : ''}</option>{/each}
              </optgroup>
              <optgroup label="Ready">
                {#each good as f (f.name)}<option value={files.indexOf(f)}>{f.name}</option>{/each}
              </optgroup>
            {:else}
              {#each files as f, i (f.name)}<option value={i}>{f.name}</option>{/each}
            {/if}
          </select>
        </label>
        {#if bad.length}<p class="skip pk-skip">{skips}</p>{/if}
      </div>

      <section class="editor" aria-label="Editor">
        <div class="tools" role="toolbar" aria-label="Editor tools">
          <div class="seg" role="group" aria-label="Show">
            <button class:on={!current.fail} aria-pressed={!current.fail} disabled={!!current.fail}>Worksheet</button>
            <button class:on={!!current.fail} aria-pressed={!!current.fail}>Source PDF</button>
          </div>
          <span class="divider edit-only"></span>
          <div class="edit-only toolset">
            {#each tools as t (t.k)}
              <button
                class="tool"
                class:on={tool === t.k && !current.fail}
                aria-pressed={tool === t.k && !current.fail}
                aria-label={t.text}
                disabled={!!current.fail}
                use:tooltip={{ text: t.text, keys: t.keys }}
                onclick={() => (tool = t.k)}
              >
                <Icon name={t.icon} size={18} />
              </button>
            {/each}
          </div>
          <div class="grow"></div>
          <div class="zoomer edit-only">
            <button class="tool" disabled={!!current.fail} onclick={() => (zoom = Math.max(50, zoom - 10))} aria-label="Zoom out" use:tooltip={{ text: 'Zoom out', keys: '−' }}>
              <Icon name="minus" size={18} />
            </button>
            <span class="zoom" class:off={!!current.fail} aria-live="polite">{zoom}%</span>
            <button class="tool" disabled={!!current.fail} onclick={() => (zoom = Math.min(200, zoom + 10))} aria-label="Zoom in" use:tooltip={{ text: 'Zoom in', keys: '+' }}>
              <Icon name="plus" size={18} />
            </button>
          </div>
          <span class="divider edit-only"></span>
          <button class="tool dl" aria-label="Download this worksheet" disabled={!!current.fail || rebuilding} use:tooltip={{ text: 'Download this worksheet only' }}>
            <Icon name="download" size={18} />
          </button>
        </div>
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div class="canvas" onclick={canvasClick} onscroll={track}>
          {#if current.fail}
            {#key current.name}
              <!-- No questions and scans share one layout: the source pages sit beside the card (below it when narrow), so the paper itself is in view. -->
              <div in:fade={{ duration: ms(200) }} class="fail-stack" class:with-pages={current.fail === 'none' || current.fail === 'scan'}>
                <div class="fail-wrap">
                  <FailurePanel kind={current.fail} name={current.name} pages={current.fail === 'scan' ? 8 : 6} ready={good.length} />
                </div>
                {#if current.fail === 'none' || current.fail === 'scan'}
                  <div class="side-pages" aria-label="Source PDF pages">
                    {#each [1, 4] as first (first)}<MockPage mode="source" {first} labels={current.fail === 'scan'} scan={current.fail === 'scan'} />{/each}
                  </div>
                {/if}
              </div>
            {/key}
          {:else}
            <div class="rebuild-anchor" aria-hidden="true">
              {#if rebuilding}
                <div class="rebuild" transition:fly={{ y: -6, duration: ms(180), easing: cubicOut }}>
                  <span class="spin"><Icon name="refresh" size={16} /></span>Rebuilding {good.length} worksheets…
                </div>
              {/if}
            </div>
            <div class="pages" class:dim={rebuilding} style:width="{zoom * 4.6}px">
              {#each [1, 4] as first, i (first)}
                <div in:fly={{ y: 12, delay: ms(120 + i * 80), duration: ms(320), easing: cubicOut }}>
                  <MockPage mode="worksheet" {first} {selected} onselect={(q) => (selected = q)} />
                </div>
              {/each}
            </div>
          {/if}
        </div>
        {#if zipFailed}
          <!-- One pattern at every size: a bar docked above the status bar, in the flow, so it covers nothing. Phones get it as a bottom sheet, and the work area pads for it. -->
          <div class="zipbar" role="alert" bind:clientHeight={zipH} transition:fly={{ y: 16, duration: ms(240), easing: cubicOut }}>
            <span class="ticon"><Icon name="alert" size={18} /></span>
            <div class="ztext">
              <p class="ttitle">Couldn’t make the ZIP file</p>
              <p class="ttext">Your {good.length} worksheets are fine. Try again, or download them one at a time.</p>
            </div>
            <div class="tact">
              <button class="btn small" onclick={retry}><Icon name="refresh" size={16} />Try again</button>
              <button class="btn ghost small" onclick={() => (zipFailed = false)}>Dismiss</button>
            </div>
          </div>
        {/if}
        <div class="status">
          {#if current.fail}
            <span>{offReason}</span>
          {:else}
            <span>{selected === null ? `Page ${viewPage}` : `Question ${selected} · page ${pageOf(selected)}`} of {PAGES} · 6 questions</span>
          {/if}
          <span class="phone-only">Open Margin on a tablet or computer to use the Editor.</span>
        </div>
      </section>

      <aside class="inspector" class:batch-mode={selected === null} aria-label={selected ? 'Selected question' : 'Batch settings'}>
        {#key selected}
          <div in:fly={{ x: 8, duration: ms(200), easing: cubicOut }}>
            {#if selected}
              <div class="band">
                <button class="back" onclick={() => (selected = null)} aria-label="Back to batch settings" use:tooltip={{ text: 'Back to batch settings', keys: 'Esc' }}>
                  <Icon name="arrow-left" size={18} />
                </button>
                <h2 class="band-title">Question {selected}</h2>
              </div>
              <div class="group">
                {#if hasParts(selected)}
                  <div class="row">
                    <span id="split-label">Split at sub-parts</span>
                    <button class="f-switch" class:on={split} role="switch" aria-checked={split} aria-labelledby="split-label" onclick={() => (split = !split)}></button>
                  </div>
                {:else}
                  <p class="muted none">No sub-parts in this question.</p>
                {/if}
                <p class="tools-hint">Move <kbd>M</kbd> changes where it starts or ends. Split <kbd>S</kbd> cuts it in two.</p>
              </div>
              {#if warnings[selected]}
                <div class="label pad">Warnings</div>
                <div class="callout"><Icon name="alert" size={16} /><span>{warnings[selected]}</span></div>
              {/if}
              <div class="label pad">Skipped label matches</div>
              <p class="muted inset">2 label matches were not treated as questions. <button class="link">Show them</button></p>
              <div class="discard">
                <button class="tertiary"><Icon name="trash" size={16} />Not a question</button>
              </div>
            {:else}
              <div class="band">
                <h2 class="band-title">Batch settings</h2>
              </div>
              <!-- A fixed slot: both messages share one grid cell, so swapping them never moves the controls below. -->
              <div class="isub" role="status">
                <p class:gone={rebuilding}>Applies to all {good.length} worksheets. Changing a setting rebuilds them.</p>
                <p class="busy" class:gone={!rebuilding} id="rebuild-why">
                  <span class="spin"><Icon name="refresh" size={14} /></span><span>Rebuilding {good.length} worksheets. Download waits for it.</span>
                </p>
              </div>
              <div class="group">
                <BatchPanel onchange={rebuild} />
              </div>
              <p class="hint-select"><Icon name="pointer" size={16} />Select a question on the page to see its sub-parts and warnings.</p>
            {/if}
          </div>
        {/key}
      </aside>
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
  .progress .reason {
    color: var(--danger);
  }
  .track {
    height: 6px;
    background: var(--sunken);
    border-radius: 999px;
    overflow: hidden;
    margin-bottom: 16px;
  }
  /* Scales from the left, so the fill always equals done / total once each step lands. */
  .fill {
    height: 100%;
    background: var(--accent);
    border-radius: inherit;
    transform-origin: left;
    transition: transform 240ms var(--ease-out);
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
    min-width: 0;
  }

  /* Workspace. */
  .work {
    flex: 1;
    display: grid;
    grid-template-columns: 264px minmax(0, 1fr) 280px;
    /* One row that fills the shell, so the canvas scrolls inside it and the page itself never scrolls. */
    grid-template-rows: minmax(0, 1fr);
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
    position: relative;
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
  .files li button:focus-visible {
    outline-offset: -2px;
  }
  /* The open paper: a raised row with a graphite bar, the same graphite as every selected control. */
  .files li button.on {
    background: var(--raised);
    box-shadow:
      var(--e1),
      0 0 0 1px var(--line);
  }
  .files li button.on::before {
    content: '';
    position: absolute;
    left: 4px;
    top: 10px;
    bottom: 10px;
    width: 3px;
    border-radius: 2px;
    background: var(--accent);
  }
  .fname {
    font-weight: 500;
    min-width: 0;
  }
  .note {
    grid-column: 2;
    font-size: 12px;
    line-height: 16px;
    color: var(--muted);
  }
  .files .dot {
    align-self: center;
    grid-row: 1;
  }

  .editor {
    container: editor / inline-size;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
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
  .seg button:hover:not(:disabled, .on) {
    color: var(--ink);
    background: color-mix(in srgb, var(--line) 70%, transparent);
  }
  .seg button.on {
    background: var(--accent);
    color: var(--accent-ink);
    box-shadow: var(--e1);
  }
  /* Inset, so the ring stays inside its own segment; the light inner ring shows on the selected (dark) segment too. */
  .seg button:focus-visible {
    outline-offset: -2px;
    box-shadow: inset 0 0 0 4px var(--raised);
  }
  .seg button:disabled {
    color: color-mix(in srgb, var(--muted) 60%, transparent);
    cursor: not-allowed;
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
  .tool:hover:not(:disabled, .on) {
    background: var(--sunken);
  }
  .tool:active:not(:disabled) {
    background: var(--line);
  }
  .tool.on {
    background: var(--accent);
    color: var(--accent-ink);
    box-shadow: var(--e1);
  }
  .tool:disabled {
    color: color-mix(in srgb, var(--muted) 55%, transparent);
    cursor: not-allowed;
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
    white-space: nowrap;
    overflow: hidden;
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

  /* One header band for all three columns: same height, same bottom rule as the toolbar. */
  .band {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    height: 52px;
    padding: 0 16px 0 24px;
    border-bottom: 1px solid var(--line);
  }
  .inspector .band {
    justify-content: flex-start;
    gap: 4px;
    padding-left: 16px;
    margin-bottom: 16px;
  }
  .band-title {
    margin: 0;
    font: 500 18px/1 var(--font-display);
    white-space: nowrap;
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

  /* Tablet: narrower side panels. File names stay on one line and truncate in the middle, so "… Sem 1.pdf" stays whole. */
  @media (max-width: 75rem) {
    .work {
      grid-template-columns: 240px minmax(0, 1fr) 256px;
    }
    .wide-only {
      display: none;
    }
    .canvas {
      padding: 24px;
    }
  }
  @media (max-width: 64rem) and (min-width: 40.01rem) {
    .add {
      width: 36px;
      padding: 0;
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
    .files,
    .inspector,
    .edit-only {
      display: none;
    }
    .tool {
      width: 44px;
      height: 44px;
    }
    /* The phone preview is read-only, so questions can't be picked or highlighted. */
    .canvas :global(.q) {
      pointer-events: none;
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
  /* The progress card sits at the optical centre, about 38% down, not the true centre. */
  .empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 32px 24px 48px;
  }
  .empty::before,
  .empty::after {
    content: '';
    flex: 2 1 0;
  }
  .empty::after {
    flex-grow: 3.6;
  }

  /* Phone file picker: a native select over a styled row, so the system sheet does the picking. */
  .picker {
    display: none;
    padding: 12px 16px 16px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
  }
  .pk-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
  }
  .pk {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 60px;
    padding: 8px 12px 8px 16px;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-sm);
    background: var(--raised);
    box-shadow: var(--e1);
    box-sizing: border-box;
  }
  .pk:has(select:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .pk:active {
    background: var(--sunken);
  }
  .pk-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .pk-name {
    font: 500 15px/20px var(--font-ui);
  }
  .pk-note {
    font-size: 13px;
    line-height: 18px;
    color: var(--muted);
  }
  .pk-note.reason {
    color: var(--danger);
  }
  .pk-pos {
    flex: none;
    font-size: 13px;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .pk :global(.icon) {
    color: var(--muted);
  }
  .pk select {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    font-size: 16px;
    cursor: pointer;
  }
  .not-phone {
    display: inline;
  }

  /* Batch list header and groups. */
  /* The batch header stays put while the list scrolls under it. */
  .files .band {
    position: sticky;
    top: 0;
    z-index: 1;
    margin-bottom: 8px;
    background: var(--surface);
  }
  .counts {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    font: 500 13px/20px var(--font-ui);
    white-space: nowrap;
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
  .files li button:hover .fix {
    text-decoration-color: currentColor;
  }

  /* Failure panel and rebuild cue on the canvas. */
  .canvas {
    position: relative;
  }
  .fail-stack,
  .fail-wrap {
    min-height: 100%;
  }
  .canvas {
    container-type: inline-size;
  }
  .fail-stack.with-pages {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  .with-pages .fail-wrap,
  .with-pages .fail-wrap :global(.wrap) {
    min-height: 0;
    width: 100%;
  }
  .side-pages {
    width: min(360px, 100%);
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  /* Room for both: the card on the left stays in view while the pages beside it scroll. */
  @container (min-width: 800px) {
    .fail-stack.with-pages {
      display: grid;
      grid-template-columns: minmax(0, 28rem) 320px;
      justify-content: center;
      align-items: start;
      gap: 32px;
    }
    .with-pages .fail-wrap {
      position: sticky;
      top: 0;
    }
    .with-pages .fail-wrap :global(.wrap) {
      padding: 0;
    }
  }
  .zoom.off {
    color: color-mix(in srgb, var(--muted) 55%, transparent);
  }
  .pwhy {
    margin: 16px 0 0;
    padding-top: 12px;
    border-top: 1px solid var(--line);
    font-size: 13px;
    color: var(--muted);
  }
  .busy {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--ink);
    font-weight: 500;
  }
  .none {
    margin: 0;
    font-size: 14px;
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
  /* One grid cell holds both messages; the hidden one still takes space, so the slot is as tall as the longer one. */
  .isub {
    display: grid;
    margin: 0 16px 16px;
    font-size: 13px;
    line-height: 19px;
    color: var(--muted);
  }
  .isub > p {
    grid-area: 1 / 1;
    margin: 0;
  }
  .isub .gone {
    visibility: hidden;
  }
  .isub .busy {
    display: flex;
    align-items: flex-start;
    gap: 6px;
  }
  .isub .busy .spin {
    flex: none;
    margin-top: 2px;
  }
  .back {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    margin-left: -8px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--ink);
    cursor: pointer;
  }
  .back:hover {
    background: var(--sunken);
  }
  /* Dashes mean working space only, so the hint is a solid sunken box. */
  .hint-select {
    display: flex;
    gap: 8px;
    margin: 8px 16px 16px;
    padding: 12px;
    background: var(--sunken);
    border-radius: var(--radius-sm);
    font-size: 13px;
    line-height: 19px;
    color: var(--muted);
  }
  .hint-select :global(.icon) {
    flex: none;
    margin-top: 1px;
  }
  .tools-hint {
    margin: 0;
    font-size: 13px;
    line-height: 20px;
    color: var(--muted);
  }
  .tools-hint kbd {
    display: inline-block;
    min-width: 18px;
    padding: 0 4px;
    border: 1px solid var(--line-strong);
    border-bottom-width: 2px;
    border-radius: 4px;
    background: var(--raised);
    color: var(--ink);
    font: 600 11px/16px var(--font-ui);
    text-align: center;
    box-sizing: border-box;
  }
  /* "Not a question" is a quiet tertiary action: plain text until hovered, then the danger colour. */
  .discard {
    padding: 16px 8px;
  }
  .tertiary {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    padding: 0 8px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--muted);
    font: 500 14px/1 var(--font-ui);
    cursor: pointer;
    transition:
      color var(--fast),
      background-color var(--fast);
  }
  .tertiary:hover {
    color: var(--danger);
    background: var(--danger-soft);
  }
  .tertiary:active {
    background: color-mix(in srgb, var(--danger) 18%, var(--danger-soft));
  }

  /* What Download skips, said where the skipped papers are listed. */
  .skip {
    margin: 0 16px 8px 24px;
    font-size: 12px;
    line-height: 17px;
    color: var(--muted);
  }
  .pk-skip {
    margin: 8px 0 0;
    font-size: 13px;
    line-height: 18px;
  }

  /* ZIP failure: a bar docked above the status bar, in the editor column's flow. */
  .zipbar {
    flex: none;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    background: var(--raised);
    border-top: 1px solid var(--line);
    box-shadow: 0 -8px 24px -12px rgb(60 45 20 / 0.25);
    position: relative;
    z-index: 2;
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
  .ztext {
    flex: 1;
    min-width: 0;
  }
  .ttitle {
    margin: 0;
    font: 600 15px/20px var(--font-ui);
  }
  .ttext {
    margin: 0;
    font-size: 14px;
    line-height: 20px;
    color: var(--muted);
  }
  .tact {
    flex: none;
    display: flex;
    gap: 8px;
  }
  /* A narrow editor column (tablet) puts the buttons under the text. */
  @container editor (max-width: 600px) {
    .zipbar {
      flex-wrap: wrap;
      align-items: flex-start;
    }
    .ztext {
      flex-basis: calc(100% - 44px);
    }
    .tact {
      margin-left: 44px;
    }
  }

  @media (max-width: 40rem) {
    .not-phone {
      display: none;
    }
    .bar-chip {
      order: 3;
      flex: 1 1 100%;
    }
    .picker {
      display: block;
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
    /* Phones: the same message as a bottom sheet; the work area pads by its height, so it hides nothing. */
    .work {
      padding-bottom: var(--zip-pad, 0px);
    }
    .zipbar {
      position: fixed;
      left: 8px;
      right: 8px;
      bottom: 8px;
      z-index: 50;
      flex-wrap: wrap;
      align-items: flex-start;
      padding: 16px;
      border: 1px solid var(--line);
      border-radius: var(--radius-lg);
      box-shadow: var(--e3);
    }
    .ztext {
      flex-basis: calc(100% - 44px);
    }
    .tact {
      flex: 1 1 100%;
      margin-left: 0;
    }
    .tact .btn {
      flex: 1;
    }
    /* Phones scroll the work area under a fixed header, so the cue sits just below it rather than half under it. */
    .rebuild {
      margin-top: 8px;
    }
  }
</style>
