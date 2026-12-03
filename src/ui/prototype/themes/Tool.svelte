<script lang="ts">
  // PROTOTYPE, throwaway: the tool at "/app", a workspace that fits a full-size Editor canvas. Phones get a read-only preview.
  import { fade, fly, scale } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import Icon from './Icon.svelte';
  import MockPage from './MockPage.svelte';

  let { empty, ondrop, onhome }: { empty: boolean; ondrop: () => void; onhome: () => void } = $props();

  const files = [
    { name: 'CS2040 AY23-24 Sem 1.pdf', status: 'ok', note: '6 questions · 11 sub-parts' },
    { name: 'CS2040 AY22-23 Sem 2.pdf', status: 'warn', note: '5 questions · 1 warning' },
    { name: 'Tutorial 04.pdf', status: 'ok', note: '4 questions' },
    { name: 'Scanned midterm.pdf', status: 'bad', note: 'Unreadable PDF: mark questions in the Editor' },
  ];
  const statusText: Record<string, string> = { ok: 'Ready', warn: 'Has a warning', bad: 'Unreadable PDF' };
  let active = $state(0);
  let selected = $state<number | null>(3);
  let zoom = $state(100);
  let split = $state(true);
  let tool = $state<'select' | 'move' | 'split'>('select');

  // Fakes a Batch running: each file finishes in turn after the drop.
  let done = $state(0);
  let processing = $state(false);
  function fakeDrop() {
    processing = true;
    done = 0;
    const tick = setInterval(() => {
      done++;
      if (done === files.length) {
        clearInterval(tick);
        setTimeout(() => {
          processing = false;
          ondrop();
        }, 500);
      }
    }, 450);
  }
  $effect(() => {
    if (!empty) done = files.length;
  });
</script>

<div class="shell">
  <header class="bar">
    <button class="brand" onclick={onhome} aria-label="Margin home"><span class="mark" aria-hidden="true">M</span>Margin</button>
    <button class="chip" aria-haspopup="menu">
      <span class="label">Rule set</span>
      <span class="chip-name">NUS Past Year (Question N)</span>
      <Icon name="chevron-down" size={16} />
    </button>
    {#if !empty}
      <div class="actions" in:fade={{ duration: 200 }}>
        <button class="btn ghost small add" aria-label="Add PDFs"><Icon name="file-plus" size={18} /><span class="wide-only">Add PDFs</span></button>
        <button class="btn small"><Icon name="download" size={18} />Download all<span class="count">3</span></button>
      </div>
    {/if}
  </header>

  {#if empty}
    <main class="empty" out:fade={{ duration: 150 }}>
      {#if !processing}
        <div class="intro" in:fade={{ duration: 200 }}>
          <h1>Drop in your papers</h1>
          <p class="muted">Margin adds working space under every question. You can adjust any worksheet in the Editor before you download it.</p>
        </div>
        <button class="drop" onclick={fakeDrop}>
          <span class="sheets" aria-hidden="true">
            <span class="s s1"></span><span class="s s2"></span><span class="s s3"></span>
          </span>
          <span class="big">Drop PDFs here</span>
          <span class="hint">or <u>choose files</u> · up to 100 at once</span>
        </button>
        <p class="private"><Icon name="lock" size={16} />Processed right in your browser. Your PDFs never leave your device.</p>
      {:else}
        <div class="progress" in:scale={{ start: 0.97, duration: 240, easing: cubicOut }} role="status">
          <div class="ptitle"><span>Making worksheets</span><span class="muted">{done} of {files.length}</span></div>
          <div class="track"><div class="fill" style:width="{(done / files.length) * 100}%"></div></div>
          <ul>
            {#each files as f, i (f.name)}
              <li in:fly={{ y: 6, delay: i * 60, duration: 240, easing: cubicOut }}>
                <span class="dot {i < done ? f.status : i === done ? 'busy' : 'wait'}"></span>
                <span class="pname">{f.name}</span>
                <span class="muted pnote">{i < done ? f.note : i === done ? 'Working…' : 'Waiting'}</span>
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    </main>
  {:else}
    <div class="work" in:fade={{ duration: 240 }}>
      <aside class="files" aria-label="Batch">
        <div class="label pad">Batch · {files.length} PDFs</div>
        <ul>
          {#each files as f, i (f.name)}
            <li in:fly={{ x: -8, delay: 60 + i * 40, duration: 240, easing: cubicOut }}>
              <button class:on={active === i} aria-current={active === i} onclick={() => (active = i)}>
                <span class="dot {f.status}" role="img" aria-label={statusText[f.status]}></span>
                <span class="fname">{f.name}</span>
                <span class="note">{f.note}</span>
              </button>
            </li>
          {/each}
        </ul>
      </aside>

      <section class="editor" aria-label="Editor">
        <div class="tools" role="toolbar" aria-label="Editor tools">
          <div class="seg" role="group" aria-label="Show">
            <button class="on" aria-pressed="true">Worksheet</button>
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
          <button class="btn ghost small dl" aria-label="Download worksheet" title="Download worksheet"><Icon name="download" size={18} /><span class="dl-text">Download<span class="wide-only">&nbsp;worksheet</span></span></button>
        </div>
        <div class="canvas">
          <div class="pages" style:width="{zoom * 4.6}px">
            {#each [1, 4] as first, i (first)}
              <div in:fly={{ y: 12, delay: 120 + i * 80, duration: 320, easing: cubicOut }}>
                <MockPage mode="worksheet" {first} {selected} onselect={(q) => (selected = q)} />
              </div>
            {/each}
          </div>
        </div>
        <div class="status">
          <span>Page 1 of 4 · 6 questions · working space adds 3 pages</span>
          <span class="phone-only">Open Margin on a tablet or computer to use the Editor.</span>
        </div>
      </section>

      <aside class="inspector" aria-label="Selected question">
        {#key selected}
          <div in:fly={{ x: 8, duration: 200, easing: cubicOut }}>
            {#if selected}
              <div class="ihead">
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
              <p class="muted pad">Select a question on the page to adjust it.</p>
            {/if}
          </div>
        {/key}
      </aside>
    </div>
  {/if}
</div>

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
  .chip {
    display: flex;
    gap: 8px;
    align-items: center;
    min-width: 0;
    height: 36px;
    padding: 0 12px 0 14px;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    background: var(--raised);
    color: var(--ink);
    font: 14px/1 var(--font-ui);
    cursor: pointer;
    box-shadow: var(--e1);
    transition:
      box-shadow var(--fast),
      border-color var(--fast);
  }
  .chip:hover {
    border-color: var(--control);
    box-shadow: var(--e2);
  }
  .chip :global(.icon) {
    color: var(--muted);
  }
  .chip-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .actions {
    display: flex;
    gap: 8px;
    margin-left: auto;
  }
  .count {
    display: inline-grid;
    place-items: center;
    min-width: 20px;
    height: 20px;
    padding: 0 6px;
    margin-left: 2px;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.16);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    box-sizing: border-box;
  }
  .grow {
    flex: 1;
  }
  .muted {
    color: var(--muted);
  }

  /* Empty state. */
  .empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 32px;
    padding: 32px 24px 64px;
  }
  .intro {
    text-align: center;
    max-width: 34rem;
  }
  .intro h1 {
    font: 500 36px/1.15 var(--font-display);
    letter-spacing: -0.01em;
    margin: 0 0 12px;
  }
  .intro p {
    font-size: 16px;
    line-height: 1.55;
    margin: 0;
  }
  .drop {
    width: min(40rem, 100%);
    padding: 56px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    border: 1.5px dashed var(--control);
    border-radius: var(--radius-lg);
    background: var(--surface);
    color: var(--ink);
    cursor: pointer;
    font-family: var(--font-ui);
    box-shadow: var(--e1);
    transition:
      border-color var(--base),
      background-color var(--base),
      box-shadow var(--base);
  }
  .drop:hover {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent-soft) 35%, var(--surface));
    box-shadow: var(--e2);
  }
  .drop:active {
    background: color-mix(in srgb, var(--accent-soft) 55%, var(--surface));
  }
  .drop:focus-visible {
    outline-offset: 4px;
  }
  .sheets {
    position: relative;
    width: 52px;
    height: 64px;
    margin-bottom: 16px;
  }
  .s {
    position: absolute;
    inset: 0;
    background: var(--paper);
    border-radius: 4px;
    box-shadow: var(--e2), 0 0 0 1px rgb(60 45 20 / 0.06);
    transition: transform var(--base) var(--ease-out);
  }
  .s3 {
    background:
      repeating-linear-gradient(to bottom, var(--line-strong) 0 1px, transparent 1px 8px) 10px 14px / 32px 17px no-repeat,
      repeating-linear-gradient(to bottom, color-mix(in srgb, var(--accent) 18%, transparent) 0 1px, transparent 1px 6px) 10px 38px / 32px 13px no-repeat,
      var(--paper);
  }
  .s1 {
    transform: rotate(-8deg) translateX(-6px);
  }
  .s2 {
    transform: rotate(6deg) translateX(6px);
  }
  .drop:hover .s1 {
    transform: rotate(-12deg) translate(-12px, 2px);
  }
  .drop:hover .s2 {
    transform: rotate(10deg) translate(12px, 2px);
  }
  .drop:hover .s3 {
    transform: translateY(-4px);
  }
  .big {
    font: 500 22px/1.2 var(--font-display);
  }
  .hint {
    color: var(--muted);
    font-size: 14px;
  }
  .hint u {
    text-underline-offset: 3px;
    color: var(--ink);
  }
  .private {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    color: var(--muted);
    font-size: 14px;
    text-align: center;
  }
  .private :global(.icon) {
    color: var(--ok);
  }
  @media (max-width: 40rem) {
    .private {
      display: block;
    }
    .private :global(.icon) {
      display: inline-block;
      vertical-align: -3px;
      margin-right: 6px;
    }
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
  .files .pad {
    padding: 16px 16px 8px 24px;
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
    .chip {
      order: 3;
      flex: 1 1 100%;
      height: 44px;
    }
    .chip-name {
      flex: 1;
      text-align: left;
    }
    .add {
      width: 44px;
      padding: 0;
    }
    .intro h1 {
      font-size: 30px;
    }
    .drop {
      padding: 40px 24px;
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
    .files .pad {
      padding-left: 16px;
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
</style>
