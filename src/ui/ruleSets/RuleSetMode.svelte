<script lang="ts">
  import { onMount } from 'svelte';
  import type { RuleSet } from '../../engine';
  import type { RuleSetLibrary } from '../../ruleSets/library';
  import type { Editing } from '../../workspace';
  import { takeFiles } from '../files';
  import Icon from '../Icon.svelte';
  import FileName from '../workspace/FileName.svelte';
  import { paperGroups, startPaper, type PreviewPaper } from './previewPapers';
  import RuleFields from './RuleFields.svelte';
  import RulePreview from './RulePreview.svelte';
  import { samplePaper } from './samplePaper';
  import type { SampleRun } from './sections/types';

  interface Props {
    library: RuleSetLibrary;
    editing: Editing;
    onclose: (saved: boolean) => void;
    papers?: PreviewPaper[];
    selected?: number | null;
  }

  let { library, editing, onclose, papers = [], selected = null }: Props = $props();

  // svelte-ignore state_referenced_locally
  const entry = library.get(editing.id)!;
  let draft = $state(structuredClone(entry.ruleSet));
  const errors = $derived(library.validate(entry.id, $state.snapshot(draft) as RuleSet));
  let saveError = $state('');
  let sample = $state.raw<SampleRun>({ plan: null, heights: [] });
  let heading = $state<HTMLElement>();
  let stage = $state<HTMLElement>();

  // svelte-ignore state_referenced_locally
  const start = startPaper(papers, selected);
  let on = $state<'sample' | 'yours'>(start ? 'yours' : 'sample');
  let pickedId = $state(start?.id ?? null);
  let previewOnlyPaper = $state.raw<PreviewPaper | null>(null);
  let chooser = $state<HTMLInputElement>();

  const yours = $derived(papers.length ? (papers.find((p) => p.id === pickedId) ?? papers[0]) : previewOnlyPaper);
  const shown = $derived(on === 'sample' ? samplePaper : yours);
  const groups = $derived(paperGroups(papers));

  function choose(event: Event) {
    const [file] = takeFiles(event);
    if (file) previewOnlyPaper = { id: null, name: file.name, source: file };
  }

  onMount(() => heading?.focus());

  function skipToPreview(event: MouseEvent) {
    event.preventDefault();
    stage?.focus();
  }

  function done() {
    try {
      library.save(entry.id, $state.snapshot(draft) as RuleSet);
      onclose(true);
    } catch (e) {
      saveError = e instanceof Error ? e.message : String(e);
    }
  }
</script>

<main class="mode" aria-label="Edit “{entry.ruleSet.name}”">
  <header class="bar">
    <div class="title">
      <span class="label">Editing rule set</span>
      <h1 bind:this={heading} tabindex="-1">{draft.name.trim() || 'Untitled rule set'}</h1>
    </div>
    <div class="grow"></div>
    {#if errors.length}
      <span class="hint" id="done-why">Fix the sections marked “Needs a fix” to save.</span>
    {/if}
    {#if saveError}
      <span class="hint bad" role="alert">{saveError}</span>
    {/if}
    <button type="button" onclick={() => onclose(false)}>Cancel</button>
    <button type="button" class="btn small" disabled={errors.length > 0} aria-describedby={errors.length ? 'done-why' : undefined} onclick={done}>
      <Icon name="check" size={18} />Done
    </button>
  </header>
  <div class="body">
    <aside class="side" aria-label="Rule set settings">
      <a class="skip" href="#rule-preview" onclick={skipToPreview}>Skip to preview</a>
      <RuleFields bind:ruleSet={draft} {errors} {sample} />
    </aside>
    <section bind:this={stage} class="stage" id="rule-preview" aria-label="Preview" tabindex="-1">
      <RulePreview paper={shown} bind:ruleSet={draft} {errors} onrun={(run) => (sample = run)}>
        {#snippet source()}
          <div class="f-seg source" role="group" aria-label="Preview on">
            <button type="button" aria-pressed={on === 'sample'} onclick={() => (on = 'sample')}>Sample paper</button>
            <button type="button" aria-pressed={on === 'yours'} onclick={() => (on = 'yours')}>Your paper</button>
          </div>
        {/snippet}
        {#if on === 'yours'}
          {#if yours}
            <div class="srcbar">
              {#if papers.length > 1}
                <label class="ppick">
                  <span class="ppick-name"><FileName name={yours.name} /></span>
                  <span class="ppick-pos">{papers.indexOf(yours) + 1} of {papers.length}</span>
                  <Icon name="chevron-down" size={16} />
                  <select aria-label="Paper to preview" bind:value={pickedId}>
                    {#if groups}
                      {#each groups as group (group.course)}
                        <optgroup label={group.course}>
                          {#each group.papers as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
                        </optgroup>
                      {/each}
                    {:else}
                      {#each papers as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
                    {/if}
                  </select>
                </label>
                <span class="srcnote">From this batch</span>
              {:else}
                <span class="pfile"><FileName name={yours.name} /></span>
                {#if papers.length === 0}
                  <button type="button" class="link" onclick={() => chooser?.click()}>Choose another…</button>
                  <span class="srcnote">Only for this preview. It isn’t added to your batch.</span>
                {:else}
                  <span class="srcnote">From this batch</span>
                {/if}
              {/if}
            </div>
          {:else}
            <div class="choose-own">
              <div class="choose-card">
                <span class="cc-icon"><Icon name="file-plus" size={22} /></span>
                <h2>Preview on one of your PDFs</h2>
                <p>See what these rules find on a paper from your course. It’s only for this preview and isn’t added to your batch.</p>
                <button type="button" class="btn" onclick={() => chooser?.click()}><Icon name="file-plus" size={18} />Choose a PDF…</button>
                <p class="cc-quiet"><Icon name="lock" size={14} />Your PDFs are never sent to us.</p>
              </div>
            </div>
          {/if}
        {/if}
      </RulePreview>
      <input bind:this={chooser} type="file" accept="application/pdf,.pdf" hidden onchange={choose} />
    </section>
  </div>
  <div class="phone-block">
    <Icon name="monitor" size={28} />
    <h2>Editing rule sets needs a larger screen</h2>
    <p>Open Margin on a tablet or computer to change this rule set. You can still pick, import and share rule sets here.</p>
    <button type="button" onclick={() => onclose(false)}><Icon name="arrow-left" size={18} />Back</button>
  </div>
</main>

<style>
  .mode {
    height: 100vh;
    height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  .bar {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: var(--space-1);
    height: 56px;
    padding: 0 var(--space-2) 0 20px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    flex: none;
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
  h1 {
    margin: 0;
    font: 500 18px/1.2 var(--font-display);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .grow {
    flex: 1;
  }
  .hint {
    color: var(--muted);
    font-size: 13px;
  }
  .hint.bad {
    color: var(--danger);
  }
  .body {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 380px minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }
  .side {
    position: relative;
    overflow: auto;
    background: var(--surface);
    border-right: 1px solid var(--line);
  }
  .skip {
    position: absolute;
    top: var(--space-1);
    left: 12px;
    z-index: 3;
    padding: var(--space-1) 12px;
    border: 1px solid var(--ink);
    border-radius: var(--radius-sm);
    background: var(--paper);
    font: 600 14px/1.2 var(--font-ui);
    text-decoration: none;
    transform: translateY(-200%);
  }
  .skip:focus {
    transform: none;
  }
  .stage:focus-visible {
    outline-offset: -2px;
  }
  .stage {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: var(--sunken);
  }
  .source {
    width: 240px;
  }
  .srcbar {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    box-sizing: border-box;
    padding: 6px var(--space-3);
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
  .link {
    min-height: 0;
    height: auto;
    padding: 0;
    border: 0;
    background: none;
    box-shadow: none;
    color: var(--ink);
    font: inherit;
    font-weight: 500;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: var(--line-strong);
  }
  .link:focus-visible {
    text-decoration-color: currentColor;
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
    box-shadow: var(--press-edge);
    box-sizing: border-box;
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
    flex: 1;
    overflow: auto;
    display: grid;
    grid-template-columns: minmax(0, 30rem);
    justify-content: center;
    align-content: start;
    padding: 10vh var(--space-4) var(--space-4);
  }
  .choose-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 36px var(--space-4) var(--space-3);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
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
    margin: var(--space-half) 0 0;
    font: 500 22px/1.25 var(--font-display);
  }
  .choose-card p {
    margin: 0;
    color: var(--muted);
    line-height: 1.55;
    font-size: 15px;
  }
  .choose-card .btn {
    margin-top: var(--space-1);
  }
  .choose-card .cc-quiet {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: var(--space-1);
    font-size: 13px;
  }
  .cc-quiet :global(.icon) {
    color: var(--ok);
  }
  @media (hover: hover) {
    .ppick:hover {
      border-color: var(--control);
    }
    .link:hover {
      text-decoration-color: currentColor;
    }
  }
  .phone-block {
    display: none;
  }
  @media (max-width: 75rem) {
    .body {
      grid-template-columns: 340px minmax(0, 1fr);
    }
  }
  @media (max-width: 40rem) {
    .bar,
    .body {
      display: none;
    }
    .phone-block {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: var(--space-4) var(--space-3);
      text-align: center;
    }
    .phone-block h2 {
      margin: var(--space-1) 0 0;
      font: 500 24px/1.25 var(--font-display);
    }
    .phone-block p {
      margin: 0 0 12px;
      color: var(--muted);
      line-height: 1.55;
    }
  }
</style>
