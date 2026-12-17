<script lang="ts">
  import { onMount } from 'svelte';
  import type { RuleSet } from '../../engine';
  import type { RuleSetLibrary } from '../../ruleSets/library';
  import { paperGroups, paperKey, plural, PREVIEW_ONLY, startPaper, withPreviewOnly, type Editing, type EditingKind, type PreviewPaper, type RuleSetMenu } from '../../workspace';
  import ConfirmDialog from '../dialogs/ConfirmDialog.svelte';
  import { takeFiles } from '../files';
  import Icon from '../Icon.svelte';
  import FileName from '../workspace/FileName.svelte';
  import RuleFields from './RuleFields.svelte';
  import RulePreview from './RulePreview.svelte';
  import type { SampleRun } from './sections/types';
  import { shownErrors, type FieldPlace } from './summaries';

  interface Props {
    library: RuleSetLibrary;
    menu: RuleSetMenu;
    editing: Editing;
    papers?: PreviewPaper[];
    selected?: number | null;
  }

  let { library, menu, editing, papers = [], selected = null }: Props = $props();

  // svelte-ignore state_referenced_locally
  const { id, kind, draft: opened } = editing;
  let draft = $state(structuredClone(opened));
  const snapshot = $derived($state.snapshot(draft) as RuleSet);
  const errors = $derived(library.validate(id, snapshot));
  const PREVIEW_RUNS_WITHOUT = ['name', 'questionLabel.words'];
  const previewErrors = $derived(errors.filter((e) => !PREVIEW_RUNS_WITHOUT.includes(e.field)));
  const labelsMissing = $derived(errors.some((e) => e.field === 'questionLabel.words'));
  let left = $state<FieldPlace[]>([]);
  const shownToFix = $derived(shownErrors(errors, left, editing.triedDone));
  const leave = (place: FieldPlace) => {
    if (!left.includes(place)) left = [...left, place];
  };

  $effect(() => menu.updateDraft(snapshot));

  const EYEBROWS: Record<EditingKind, string> = { own: 'Editing rule set', copy: 'Editing a copy', new: 'New rule set' };

  let sample = $state.raw<SampleRun>({ plan: null, heights: [] });
  let heading = $state<HTMLElement>();
  let fields = $state<RuleFields>();
  let stage = $state<HTMLElement>();

  // svelte-ignore state_referenced_locally
  const start = startPaper(papers, selected);
  const picked = $derived(editing.previewing ?? (start ? paperKey(start) : null));
  const previewOnly = $derived(editing.previewOnly);
  let chooser = $state<HTMLInputElement>();

  const all = $derived(withPreviewOnly(papers, previewOnly));
  const shown = $derived(all.find((p) => paperKey(p) === picked) ?? all[0] ?? null);
  const groups = $derived(paperGroups(papers));

  function choose(event: Event) {
    const [file] = takeFiles(event);
    if (file) menu.choosePreviewOnly(file);
  }

  const noQuestions = $derived(editing.noQuestions);
  const warningTitle = (papers: PreviewPaper[]) =>
    `${plural(papers.length, 'paper', 'papers')}${papers.every((p) => p.id !== null) ? ' in your batch' : ''} would find no questions`;
  const warningNames = (papers: PreviewPaper[]) => papers.map((p) => (p.id === null ? `${p.name} (preview only)` : p.name)).join(', ');

  onMount(() => heading?.focus());

  function cancelByEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.defaultPrevented || editing.discarding || editing.noQuestions) return;
    event.preventDefault();
    menu.cancelEditing();
  }

  function skipToPreview(event: MouseEvent) {
    event.preventDefault();
    stage?.focus();
  }
</script>

<svelte:window onkeydown={cancelByEscape} />

<main class="mode" aria-label={kind === 'new' ? EYEBROWS.new : `Edit “${opened.name}”`}>
  <header class="bar">
    <div class="title">
      <span class="label">{EYEBROWS[kind]}</span>
      <h1 bind:this={heading} tabindex="-1" class:untitled={!draft.name.trim()}>{draft.name.trim() || 'Untitled rule set'}</h1>
    </div>
    <div class="grow"></div>
    {#if editing.checking}
      <span class="hint" role="status">Checking your batch…</span>
    {/if}
    {#if editing.saveError}
      <span class="hint bad" role="alert">{editing.saveError}</span>
    {/if}
    <button type="button" aria-keyshortcuts="Escape" onclick={() => menu.cancelEditing()}>Cancel</button>
    <button type="button" class="btn small" disabled={editing.checking} onclick={() => menu.done()}>
      <Icon name="check" size={18} />Done
    </button>
  </header>
  <div class="body">
    <aside class="side" aria-label="Rule set settings">
      <a class="skip" href="#rule-preview" onclick={skipToPreview}>Skip to preview</a>
      <RuleFields bind:this={fields} bind:ruleSet={draft} {kind} errors={shownToFix} fix={editing.fix} {sample} onleave={leave} />
    </aside>
    <section bind:this={stage} class="stage" id="rule-preview" aria-label="Preview" tabindex="-1">
      <RulePreview paper={shown} batch={papers} bind:ruleSet={draft} errors={previewErrors} {labelsMissing} onrun={(run) => (sample = run)} onshowfield={(field) => fields?.showField('labels', field)}>
        {#snippet source()}
          {#if shown}
            <div class="picker">
              <label class="ppick">
                <span class="ppick-name"><FileName name={shown.name} /></span>
                <Icon name="chevron-down" size={16} />
                <select aria-label="Paper to preview" value={picked} onchange={(e) => menu.previewPaper(e.currentTarget.value)}>
                  {#if groups}
                    {#each groups as group (group.course)}
                      <optgroup label={group.course}>
                        {#each group.papers as p (p.id)}<option value={paperKey(p)}>{p.name}</option>{/each}
                      </optgroup>
                    {/each}
                  {:else}
                    {#each papers as p (p.id)}<option value={paperKey(p)}>{p.name}</option>{/each}
                  {/if}
                  {#if previewOnly}<option value={PREVIEW_ONLY}>{previewOnly.name} (preview only)</option>{/if}
                </select>
              </label>
              <button type="button" onclick={() => chooser?.click()}>Choose a PDF…</button>
            </div>
          {/if}
        {/snippet}
        {#if !shown}
          <div class="empty">
            <h2>No paper to preview</h2>
            <p>Pick a PDF to see what this rule set finds. It’s only for the preview and isn’t added to your batch.</p>
            <button type="button" onclick={() => chooser?.click()}>Choose a PDF to preview</button>
          </div>
        {/if}
      </RulePreview>
      <input bind:this={chooser} type="file" accept="application/pdf,.pdf" hidden onchange={choose} />
    </section>
  </div>
  <div class="phone-block">
    <Icon name="monitor" size={28} />
    <h2>Editing rule sets needs a larger screen</h2>
    <p>Open Margin on a tablet or computer to change this rule set. You can still pick, import and share rule sets here.</p>
    <button type="button" onclick={() => menu.cancelEditing()}><Icon name="arrow-left" size={18} />Back</button>
  </div>
</main>

{#if editing.discarding}
  <ConfirmDialog
    title="Discard your changes?"
    body="Your changes to {draft.name.trim() || 'this rule set'} haven’t been saved."
    cancel="Keep editing"
    confirm="Discard changes"
    plain
    onconfirm={() => menu.discardChanges()}
    oncancel={() => menu.keepEditing()}
  />
{/if}

{#if noQuestions}
  <ConfirmDialog
    title={warningTitle(noQuestions)}
    body={[warningNames(noQuestions), 'You can still save. Those papers will need their questions marked in the question editor.']}
    cancel="Keep editing"
    confirm="Save anyway"
    onconfirm={() => menu.saveAnyway()}
    oncancel={() => menu.keepEditing()}
  />
{/if}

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
  h1.untitled {
    color: var(--muted);
    font-style: italic;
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
  .picker {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    min-width: 0;
  }
  .ppick {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 36px;
    width: 240px;
    min-width: 120px;
    flex: 0 1 auto;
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
  .empty {
    align-self: center;
    width: min(420px, calc(100% - 2 * var(--space-3)));
    margin-top: 8vh;
    box-sizing: border-box;
    padding: var(--space-4) var(--space-3);
    border: 2px dashed var(--control);
    border-radius: var(--radius);
    background: var(--raised);
    text-align: center;
  }
  .empty h2 {
    margin: 0 0 var(--space-1);
    font: 500 20px/1.25 var(--font-display);
  }
  .empty p {
    margin: 0 0 var(--space-2);
    color: var(--muted);
    font-size: 14px;
    line-height: 1.55;
  }
  @media (hover: hover) {
    .ppick:hover {
      border-color: var(--control);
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
