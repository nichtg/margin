<script lang="ts">
  // PROTOTYPE, throwaway: editing a rule set. "full" takes over the window (flow A); "drawer" slides in over the drop page (flow B).
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { ms } from './reveal';
  import Icon from './Icon.svelte';
  import FileName from './FileName.svelte';
  import RuleFields from './RuleFields.svelte';
  import SamplePaper, { finds, type PaperKind } from './SamplePaper.svelte';

  interface PreviewPaper {
    name: string;
    kind: PaperKind;
  }
  interface Props {
    layout: 'full' | 'drawer';
    onclose: () => void;
    // Where the preview starts (Q31b): the built-in sample, the student's own paper (none chosen yet), or one already chosen.
    src?: 'sample' | 'own' | 'picked';
    // The current batch's papers that can be previewed; empty before any drop.
    papers?: PreviewPaper[];
    // The paper to start on, when opened from the workspace.
    start?: string;
  }
  let { layout, onclose, src = 'sample', papers = [], start }: Props = $props();

  let subparts = $state(true);
  let top = $state(9);
  let bottom = $state(7);

  // "Your paper" previews a PDF from the batch or, before any drop, one chosen just for this preview (never added to the batch).
  // The prototype fakes the file picker: choosing always "picks" the same mock tutorial sheet.
  const CHOSEN: PreviewPaper = { name: 'MA1521 Tutorial 03.pdf', kind: 'four' };
  // svelte-ignore state_referenced_locally
  let source = $state<'sample' | 'own'>(src === 'sample' ? 'sample' : 'own');
  // svelte-ignore state_referenced_locally
  let chosen = $state<PreviewPaper | null>(src === 'picked' ? CHOSEN : null);
  // svelte-ignore state_referenced_locally
  let pickedName = $state(start ?? papers[0]?.name ?? '');
  const own = $derived(papers.length ? (papers.find((p) => p.name === pickedName) ?? papers[0]) : chosen);
  const shown = $derived<PreviewPaper | null>(source === 'sample' ? { name: 'Sample paper', kind: 'sample' } : own);
  const hdr = $derived<[string, string]>(
    shown && source === 'own' ? [shown.name.replace('.pdf', ''), 'Examination'] : ['CS0000 Sample examination', 'Semester 1'],
  );
  // The readout counts what the rules find on whichever paper is shown.
  const count = $derived(shown ? finds(shown.kind) : null);
  const found = $derived(
    !count
      ? ''
      : count.questions === 0
        ? 'Finds no questions'
        : `Finds ${count.questions} questions${subparts ? ` · ${count.parts} sub-parts` : ''}`,
  );

  // A long batch groups its papers by course code in the picker, so 30 names read as a few short lists.
  const groups = $derived.by(() => {
    const by = new Map<string, PreviewPaper[]>();
    for (const p of papers) {
      const code = /^[A-Z]{2,3}\d{4}/.exec(p.name)?.[0] ?? 'Other papers';
      by.set(code, [...(by.get(code) ?? []), p]);
    }
    return [...by].sort(([a], [b]) => (a === 'Other papers' ? 1 : b === 'Other papers' ? -1 : a.localeCompare(b)));
  });

  function key(e: KeyboardEvent) {
    if (layout === 'drawer' && e.key === 'Escape') onclose();
  }
</script>

<svelte:window onkeydown={key} />

{#snippet head()}
  <div class="title">
    <span class="label">Editing rule set</span>
    <h1>NUS Past Year (Question N)</h1>
  </div>
  <div class="grow"></div>
  <button class="btn ghost small" onclick={onclose}>Cancel</button>
  <button class="btn small" onclick={onclose}><Icon name="check" size={18} />Done</button>
{/snippet}

{#snippet note()}
  <p class="note">
    <Icon name="file-plus" size={18} />
    <span>Built-in sample paper. <button class="link">Preview with one of yours</button></span>
  </p>
{/snippet}

{#snippet phoneBlock()}
  <div class="phone-block">
    <Icon name="monitor" size={28} />
    <h2>Editing rule sets needs a larger screen</h2>
    <p>Open Margin on a tablet or computer to change this rule set. You can still pick, import and share rule sets here.</p>
    <button class="btn ghost" onclick={onclose}><Icon name="arrow-left" size={18} />Back</button>
  </div>
{/snippet}

{#if layout === 'full'}
  <div class="full" in:fade={{ duration: ms(200) }}>
    <header class="bar">{@render head()}</header>
    <div class="body">
      <aside class="side" aria-label="Rule set settings">
        <RuleFields bind:subparts bind:top bind:bottom />
      </aside>
      <section class="stage" aria-label="Preview">
        <div class="stagebar">
          <div class="seg" role="group" aria-label="Preview on">
            <button class:on={source === 'sample'} aria-pressed={source === 'sample'} onclick={() => (source = 'sample')}>Sample paper</button>
            <button class:on={source === 'own'} aria-pressed={source === 'own'} onclick={() => (source = 'own')}>Your paper</button>
          </div>
          {#if found}
            <span class="found" role="status"><span class="dot" class:warn={count?.questions === 0}></span>{found}</span>
          {/if}
        </div>
        {#if source === 'own' && own}
          <!-- Which of the student's papers is shown: a small picker for a batch of several, or the chosen file before any drop. -->
          <div class="srcbar">
            {#if papers.length > 1}
              <label class="ppick">
                <span class="ppick-name"><FileName name={own.name} /></span>
                <span class="ppick-pos">{papers.indexOf(own) + 1} of {papers.length}</span>
                <Icon name="chevron-down" size={16} />
                <select aria-label="Paper to preview" bind:value={pickedName}>
                  {#if papers.length > 8}
                    {#each groups as [code, list] (code)}
                      <optgroup label={code}>
                        {#each list as p (p.name)}<option value={p.name}>{p.name}</option>{/each}
                      </optgroup>
                    {/each}
                  {:else}
                    {#each papers as p (p.name)}<option value={p.name}>{p.name}</option>{/each}
                  {/if}
                </select>
              </label>
              <span class="srcnote">From this batch</span>
            {:else}
              <span class="pfile"><FileName name={own.name} /></span>
              {#if papers.length === 0}
                <button class="link" onclick={() => (chosen = CHOSEN)}>Choose another…</button>
                <span class="srcnote">Only for this preview. It isn’t added to your batch.</span>
              {:else}
                <span class="srcnote">From this batch</span>
              {/if}
            {/if}
          </div>
        {/if}
        {#if shown}
          {#key shown.name}
            <div class="pages" in:fade={{ duration: ms(160) }}>
              <SamplePaper page={1} kind={shown.kind} {hdr} {subparts} bind:top bind:bottom />
              <SamplePaper page={2} kind={shown.kind} {hdr} {subparts} bind:top bind:bottom />
            </div>
          {/key}
        {:else}
          <!-- Your paper, before any drop: choose one PDF just to preview the rules on. -->
          <div class="pages choose-own">
            <div class="choose-card">
              <span class="cc-icon"><Icon name="file-plus" size={22} /></span>
              <h2>Preview on one of your PDFs</h2>
              <p>See what these rules find on a paper from your course. It’s only for this preview and isn’t added to your batch.</p>
              <button class="btn" onclick={() => (chosen = CHOSEN)}><Icon name="file-plus" size={18} />Choose a PDF…</button>
              <p class="cc-quiet"><Icon name="lock" size={14} />Your PDFs are never sent to us.</p>
            </div>
          </div>
        {/if}
      </section>
    </div>
    {@render phoneBlock()}
  </div>
{:else}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="scrim" onclick={onclose} transition:fade={{ duration: ms(200) }}></div>
  <div class="drawer" role="dialog" aria-modal="true" aria-label="Edit rule set" transition:fly={{ x: 640, duration: ms(320), easing: cubicOut, opacity: 1 }}>
    <header class="dhead">{@render head()}</header>
    <div class="dbody">
      <div class="dfields">
        <RuleFields bind:subparts bind:top bind:bottom />
      </div>
      <div class="dpreview" aria-label="Preview">
        <div class="dptitle">
          <span class="label">Preview</span>
          <span class="found"><span class="dot"></span>{found}</span>
        </div>
        <div class="dpbody">
          <SamplePaper page={1} {subparts} bind:top bind:bottom />
          {@render note()}
        </div>
      </div>
    </div>
    {@render phoneBlock()}
  </div>
{/if}

<style>
  .full {
    height: 100vh;
    height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  .bar,
  .dhead {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 56px;
    padding: 0 16px 0 20px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    flex: none;
  }
  .bar {
    box-shadow: var(--e1);
    position: relative;
    z-index: 2;
  }
  .title {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }
  .title .label {
    line-height: 14px;
  }
  .title h1 {
    margin: 0;
    font: 500 18px/1.2 var(--font-display);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .grow {
    flex: 1;
  }
  .body {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 380px minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }
  .side {
    overflow: auto;
    background: var(--surface);
    border-right: 1px solid var(--line);
  }
  .stage {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: var(--sunken);
  }
  /* Same 52px band as the first settings row on the left, so both rules line up. */
  .stagebar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    height: 52px;
    box-sizing: border-box;
    padding: 0 24px;
    white-space: nowrap;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    flex: none;
  }
  .note {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin: 0;
    font-size: 14px;
    line-height: 20px;
    color: var(--muted);
  }
  .note :global(.icon) {
    margin-top: 1px;
    color: var(--ink);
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
  }
  .link:hover {
    text-decoration-color: currentColor;
  }
  .found {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex: none;
    font-size: 13px;
    color: var(--ink);
    font-weight: 500;
  }
  .pages {
    flex: 1;
    overflow: auto;
    padding: 32px;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 420px));
    justify-content: center;
    align-content: start;
    gap: 32px;
  }
  .phone-block {
    display: none;
  }

  /* Preview source: a two-way switch in the stage bar, the same segmented control as the workspace toolbar. */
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
  .seg button:hover:not(.on) {
    color: var(--ink);
    background: color-mix(in srgb, var(--line) 70%, transparent);
  }
  .seg button.on {
    background: var(--accent);
    color: var(--accent-ink);
    box-shadow: var(--e1);
  }
  .seg button:focus-visible {
    outline-offset: -2px;
    box-shadow: inset 0 0 0 4px var(--raised);
  }
  .found .dot.warn {
    background: var(--warn);
  }
  .srcbar {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    box-sizing: border-box;
    padding: 6px 24px;
    background: color-mix(in srgb, var(--surface) 55%, var(--sunken));
    border-bottom: 1px solid var(--line);
    font-size: 13px;
    flex: none;
    min-width: 0;
  }
  .srcnote {
    color: var(--muted);
    min-width: 0;
  }
  .pfile {
    font-weight: 500;
    min-width: 0;
  }
  .ppick {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 36px;
    width: min(340px, 100%);
    min-width: 0;
    padding: 0 10px 0 12px;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-sm);
    background: var(--raised);
    box-shadow: var(--e1);
    box-sizing: border-box;
    cursor: pointer;
  }
  .ppick:hover {
    border-color: var(--control);
  }
  .ppick:has(select:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .ppick-name {
    flex: 1;
    min-width: 0;
    font-weight: 500;
  }
  .ppick-pos {
    flex: none;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .ppick :global(.icon) {
    flex: none;
    color: var(--muted);
  }
  .ppick select {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }
  .choose-own {
    grid-template-columns: minmax(0, 30rem);
    padding-top: 10vh;
  }
  .choose-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 36px 32px 24px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    box-shadow: var(--e2);
    text-align: center;
  }
  .cc-icon {
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: var(--sunken);
    box-shadow: inset 0 0 0 1px var(--line);
  }
  .choose-card h2 {
    margin: 4px 0 0;
    font: 500 22px/1.25 var(--font-display);
  }
  .choose-card p {
    margin: 0;
    color: var(--muted);
    line-height: 1.55;
    font-size: 15px;
  }
  .choose-card .btn {
    margin-top: 8px;
  }
  .choose-card .cc-quiet {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 8px;
    font-size: 13px;
  }
  .cc-quiet :global(.icon) {
    color: var(--ok);
  }

  .scrim {
    position: fixed;
    inset: 0;
    z-index: 30;
    background: rgb(35 32 27 / 0.32);
  }
  .drawer {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 31;
    width: max(60vw, 600px);
    display: flex;
    flex-direction: column;
    background: var(--surface);
    border-left: 1px solid var(--line);
    box-shadow: var(--e3), -24px 0 64px -24px rgb(60 45 20 / 0.3);
  }
  .dbody {
    flex: 1;
    min-height: 0;
    display: grid;
    /* The preview gets a fixed, real-size column (the page draws at about 360px, as in the full editor), never a shrunken one. */
    grid-template-columns: minmax(300px, 1fr) 400px;
    grid-template-rows: minmax(0, 1fr);
  }
  .dfields {
    overflow: auto;
    border-right: 1px solid var(--line);
  }
  .dpreview {
    overflow: auto;
    background: var(--sunken);
  }
  .dptitle {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    height: 52px;
    box-sizing: border-box;
    padding: 0 20px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    white-space: nowrap;
  }
  .dpbody {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 20px;
  }
  .dpreview .note {
    font-size: 13px;
  }

  @media (max-width: 75rem) {
    .body {
      grid-template-columns: 340px minmax(0, 1fr);
    }
    .pages {
      grid-template-columns: minmax(0, 440px);
      padding: 24px;
    }
    .drawer {
      width: min(80vw, 720px);
    }
  }

  @media (max-width: 40rem) {
    .bar,
    .body,
    .dhead,
    .dbody {
      display: none;
    }
    /* Same background as the full-window version (flow A), so the page looks the same whichever way it opened. */
    .drawer {
      width: 100%;
      background: var(--bg) var(--grain);
      border-left: 0;
    }
    .phone-block {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 32px 24px;
      text-align: center;
    }
    .phone-block h2 {
      margin: 8px 0 0;
      font: 500 24px/1.25 var(--font-display);
    }
    .phone-block p {
      margin: 0 0 12px;
      color: var(--muted);
      line-height: 1.55;
    }
  }
</style>
