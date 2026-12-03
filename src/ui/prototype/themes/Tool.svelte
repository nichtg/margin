<script lang="ts">
  // PROTOTYPE, throwaway: the tool at "/app", a workspace that fits a full-size Review canvas.
  import { fade, fly, scale } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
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
  let hovering = $state(false);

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
        }, 450);
      }
    }, 420);
  }
  $effect(() => {
    if (!empty) done = files.length;
  });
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
      <div class="actions" in:fade={{ duration: 300 }}>
        <button class="btn ghost small">+ Add PDFs</button>
        <button class="btn small">Download all · 3 Worksheets</button>
      </div>
    {/if}
  </header>

  {#if empty}
    <main class="empty" out:fade={{ duration: 200 }}>
      {#if !processing}
        <div class="intro" in:fade>
          <h1>Drop in your papers.</h1>
          <p class="muted">Margin adds Working Space under every Question. You can check the result before you download.</p>
        </div>
        <button
          class="drop"
          class:hover={hovering}
          onclick={fakeDrop}
          onmouseenter={() => (hovering = true)}
          onmouseleave={() => (hovering = false)}
        >
          <span class="sheets">
            <span class="s s1"></span><span class="s s2"></span><span class="s s3"></span>
          </span>
          <span class="big">Drop PDFs here</span>
          <span class="small">or click to choose · up to 100 at once</span>
        </button>
        <p class="private"><span class="lock">●</span> Processed in your browser. Your PDFs never leave this device.</p>
      {:else}
        <div class="progress" in:scale={{ start: 0.96, duration: 300, easing: cubicOut }}>
          <div class="ptitle">Making Worksheets… <span class="muted">{done} of {files.length}</span></div>
          <div class="track"><div class="fill" style:width="{(done / files.length) * 100}%"></div></div>
          <ul>
            {#each files as f, i (f.name)}
              <li in:fly={{ y: 8, delay: i * 80, duration: 300 }}>
                <span class="dot {i < done ? f.status : 'wait'}"></span>
                <span>{f.name}</span>
                <span class="muted">{i < done ? f.note : i === done ? 'Working…' : 'Waiting'}</span>
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    </main>
  {:else}
    <div class="work" in:fade={{ duration: 350 }}>
      <aside class="files">
        <div class="label pad">Batch · 4 PDFs</div>
        <ul>
          {#each files as f, i (f.name)}
            <li in:fly={{ x: -12, delay: 100 + i * 60, duration: 350, easing: cubicOut }}>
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
          <button class="tool" title="Move a Question boundary">↕</button>
          <button class="tool" title="Split at Sub-parts">✂</button>
          <div class="grow"></div>
          <div class="zoomer">
            <button class="tool" onclick={() => (zoom = Math.max(50, zoom - 10))}>−</button>
            <span class="zoom">{zoom}%</span>
            <button class="tool" onclick={() => (zoom = Math.min(200, zoom + 10))}>+</button>
          </div>
          <span class="divider"></span>
          <button class="btn small">Download Worksheet</button>
        </div>
        <div class="canvas">
          <div class="pages" style:width="{zoom * 4.6}px">
            {#each [1, 4] as first, i (first)}
              <div in:fly={{ y: 24, delay: 200 + i * 120, duration: 500, easing: cubicOut }}>
                <MockPage mode="worksheet" {first} {selected} onselect={(q) => (selected = q)} />
              </div>
            {/each}
          </div>
        </div>
        <div class="status">Page 1 of 4 · 6 Questions · Working Space adds 3 pages</div>
      </section>

      <aside class="inspector">
        {#key selected}
          <div in:fly={{ x: 10, duration: 250, easing: cubicOut }}>
            {#if selected}
              <div class="label pad">Question {selected}</div>
              <div class="group">
                <label class="row">
                  <span>Split at Sub-parts</span>
                  <button class="switch" class:on={split} onclick={() => (split = !split)} aria-pressed={split} aria-label="Split at Sub-parts"><span></span></button>
                </label>
                <button class="btn ghost small full">Not a Question: discard</button>
              </div>
              <div class="label pad">Warnings</div>
              <div class="warn">Question 4 runs across a page break. Check where it ends.</div>
              <div class="label pad">Label matches skipped</div>
              <p class="muted">2 matches not treated as Questions. <a href="#top">Show</a></p>
            {:else}
              <p class="muted pad">Select a Question on the page to adjust it.</p>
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
    box-shadow: var(--e1);
    position: relative;
    z-index: 2;
  }
  .brand {
    font: 600 18px var(--font-display);
    display: flex;
    gap: 8px;
    align-items: center;
    cursor: pointer;
    margin-right: 12px;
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
    padding: 7px 14px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: var(--raised);
    color: var(--ink);
    font: 14px var(--font-ui);
    cursor: pointer;
    box-shadow: var(--e1);
    transition:
      box-shadow var(--fast),
      border-color var(--fast);
  }
  .chip:hover {
    border-color: var(--line-strong);
    box-shadow: var(--e2);
  }
  .caret {
    color: var(--muted);
  }
  .grow {
    flex: 1;
  }
  .actions {
    display: flex;
    gap: 8px;
  }

  .empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 24px;
    padding: 32px;
  }
  .intro {
    text-align: center;
  }
  .intro h1 {
    font: 500 34px var(--font-display);
    margin: 0 0 8px;
  }
  .drop {
    width: min(40rem, 100%);
    padding: 56px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    border: 1.5px dashed var(--line-strong);
    border-radius: calc(var(--radius) * 1.4);
    background: var(--surface);
    color: var(--ink);
    cursor: pointer;
    font-family: var(--font-ui);
    box-shadow: var(--e1);
    transition:
      transform var(--base) var(--ease-out),
      border-color var(--base),
      background-color var(--base),
      box-shadow var(--base);
  }
  .drop.hover {
    transform: scale(1.012);
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent-soft) 45%, var(--surface));
    box-shadow: var(--e2);
  }
  .sheets {
    position: relative;
    width: 56px;
    height: 64px;
    margin-bottom: 12px;
  }
  .s {
    position: absolute;
    inset: 0;
    background: var(--paper);
    border-radius: 4px;
    box-shadow: var(--e2);
    transition: transform var(--base) var(--ease-spring);
  }
  .s3 {
    background:
      repeating-linear-gradient(to bottom, transparent 0 9px, var(--line) 9px 10px) 10px 12px / 36px 40px no-repeat,
      var(--paper);
  }
  .s1 {
    transform: rotate(-8deg) translateX(-6px);
  }
  .s2 {
    transform: rotate(6deg) translateX(6px);
  }
  .drop.hover .s1 {
    transform: rotate(-16deg) translate(-16px, 4px);
  }
  .drop.hover .s2 {
    transform: rotate(14deg) translate(16px, 4px);
  }
  .drop.hover .s3 {
    transform: translateY(-6px);
  }
  .big {
    font: 500 22px var(--font-display);
  }
  .small,
  .private,
  .muted {
    color: var(--muted);
    font-size: 14px;
  }
  .lock {
    color: var(--ok);
    font-size: 9px;
    vertical-align: 2px;
    margin-right: 4px;
  }

  .progress {
    width: min(32rem, 100%);
    padding: 28px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--e3);
  }
  .ptitle {
    font: 500 18px var(--font-display);
    margin-bottom: 14px;
  }
  .track {
    height: 6px;
    background: var(--sunken);
    border-radius: 999px;
    overflow: hidden;
    margin-bottom: 18px;
  }
  .fill {
    height: 100%;
    background: linear-gradient(90deg, var(--accent), color-mix(in srgb, var(--accent) 60%, white), var(--accent));
    background-size: 200% 100%;
    border-radius: inherit;
    transition: width 400ms var(--ease-out);
    animation: shimmer 1.4s linear infinite;
  }
  @keyframes shimmer {
    to {
      background-position: -200% 0;
    }
  }
  .progress ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    font-size: 14px;
  }
  .progress li {
    display: grid;
    grid-template-columns: 10px 1fr auto;
    gap: 10px;
    align-items: center;
  }

  .work {
    flex: 1;
    display: grid;
    grid-template-columns: 264px 1fr 280px;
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
    padding: 18px 16px 8px;
  }
  .files ul {
    list-style: none;
    margin: 0;
    padding: 0 8px;
  }
  .files li button {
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
    transition: background-color var(--fast);
  }
  .files li button:hover {
    background: var(--sunken);
  }
  .files li button.on {
    background: var(--raised);
    box-shadow: var(--e1), inset 3px 0 0 var(--accent);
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
    background: var(--ok);
    transition: background-color var(--base);
  }
  .files .dot {
    margin-top: 5px;
  }
  .dot.warn {
    background: var(--warn);
  }
  .dot.bad {
    background: var(--danger);
  }
  .dot.wait {
    background: var(--line-strong);
    animation: pulse 1s ease-in-out infinite;
  }
  @keyframes pulse {
    50% {
      opacity: 0.4;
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
    padding: 8px 12px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
  }
  .seg {
    display: flex;
    padding: 3px;
    background: var(--sunken);
    border-radius: var(--radius-sm);
  }
  .seg button {
    border: 0;
    padding: 6px 12px;
    background: transparent;
    color: var(--muted);
    font: 13px var(--font-ui);
    border-radius: 6px;
    cursor: pointer;
  }
  .seg button.on {
    background: var(--raised);
    color: var(--ink);
    box-shadow: var(--e1);
  }
  .tool {
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--ink);
    font-size: 16px;
    cursor: pointer;
    transition: background-color var(--fast);
  }
  .tool:hover {
    background: var(--sunken);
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
    padding: 40px 32px;
  }
  .pages {
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 28px;
    transition: width var(--base) var(--ease-out);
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
    gap: 14px;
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
    background: var(--line-strong);
    cursor: pointer;
    transition: background-color var(--base);
  }
  .switch span {
    display: block;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: white;
    box-shadow: var(--e1);
    transition: transform var(--base) var(--ease-spring);
  }
  .switch.on {
    background: var(--accent);
  }
  .switch.on span {
    transform: translateX(16px);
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
    line-height: 1.45;
  }
  .inspector p.muted {
    padding: 0 16px;
    margin: 0;
  }
  a {
    color: var(--accent);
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
