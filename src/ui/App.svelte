<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { moveBoundary, nextQuestionId, promoteCandidate, splitQuestion, type Edge } from '../engine/boundaries';
  import { markQuestion, markSubPart, renameQuestion } from '../engine/handMarks';
  import { editQuestion } from '../engine/editorEdits';
  import type { PagePosition, QuestionEdit, QuestionId, RejectedCandidate, WorksheetOptions } from '../engine';
  import { receiveShareLink } from '../ruleSets/shareLinkArrival';
  import { optionsFrom } from '../ruleSets/starters';
  import { EngineClient } from '../worker/engineClient';
  import { RuleSetMenu, Workspace } from '../workspace';
  import ConfirmDialog from './dialogs/ConfirmDialog.svelte';
  import { download, takeFiles } from './files';
  import { browserLibrary, browserStore } from './ruleSets/browserLibrary';
  import { previewPapers } from './ruleSets/previewPapers';
  import RuleSetMode from './ruleSets/RuleSetMode.svelte';
  import ImportDialog from './workspace/ImportDialog.svelte';
  import RuleSetChip from './workspace/RuleSetChip.svelte';
  import BatchList from './workspace/BatchList.svelte';
  import PageCanvas from './workspace/PageCanvas.svelte';
  import PaperPanel from './workspace/PaperPanel.svelte';
  import PaperPicker from './workspace/PaperPicker.svelte';
  import SettingsSheet from './workspace/SettingsSheet.svelte';
  import ProgressCard from './workspace/ProgressCard.svelte';
  import SetupCard from './workspace/SetupCard.svelte';
  import TopBar from './workspace/TopBar.svelte';
  import UndoToast from './workspace/UndoToast.svelte';
  import ZipFailure from './workspace/ZipFailure.svelte';

  const engine = new EngineClient();

  const save = (file: { name: string; type: string; bytes: Uint8Array }) => download(file.bytes, file.type, file.name);
  const menu = new RuleSetMenu({
    library: browserLibrary,
    store: browserStore,
    copyText: (text) => navigator.clipboard.writeText(text),
    save,
  });
  const firstRuleSet = menu.state.current!.ruleSet;
  const workspace = new Workspace({
    build: (bytes, r) => engine.build(bytes, r.ruleSet, r.options, r.edits, r.plan),
    save,
    ruleSet: firstRuleSet,
    options: optionsFrom(firstRuleSet),
  });
  menu.connect(workspace);

  const setOptions = (options: WorksheetOptions) => workspace.setOptions(options);

  let chipOpen = $state(false);
  let barChipSlot = $state<HTMLElement>();

  // Leaving Rule Set mode applies or drops the edit, then puts focus back on the chip.
  async function closeRuleSetMode(saved: boolean) {
    menu.editorClosed(saved);
    await tick();
    barChipSlot?.querySelector('button')?.focus();
  }

  // Opening a Share Link offers its rule set, then drops it from the address bar.
  onMount(async () => {
    menu.receive(await receiveShareLink({ href: location.href, replace: (url) => history.replaceState(history.state, '', url) }));
  });

  const open = $derived($workspace.selection.paper);
  const row = $derived(open === null ? null : $workspace.rows[open]);
  const downloadNote = $derived($workspace.download.disabledReason ?? $workspace.download.skipLine);
  const single = $derived($workspace.rows.length === 1);

  // "Add the unlocked copy" and "Add a new copy" pick a file that takes the open paper's place.
  let replaceInput = $state<HTMLInputElement>();
  function replaceOpenPaper(event: Event) {
    const [file] = takeFiles(event);
    if (file && open !== null) void workspace.replace(open, file);
  }

  // Changes one question of the open paper; its worksheet rebuilds with the edits.
  function edit(question: QuestionId, change: QuestionEdit) {
    const plan = row?.item?.plan;
    if (!row || !plan || open === null) return;
    void workspace.applyEdits(open, editQuestion(plan, row.edits, question, change));
  }

  // Moves where a question of the open paper starts or ends; false when the move would leave a question empty.
  function move(question: QuestionId, edge: Edge, to: PagePosition): boolean {
    const plan = row?.item?.plan;
    if (!row || !plan || open === null) return false;
    const edits = moveBoundary(plan, row.edits, question, edge, to);
    if (edits === row.edits) return false;
    void workspace.applyEdits(open, edits);
    return true;
  }

  // Cuts a question of the open paper in two; the second half is a new question with an id of its own.
  function split(question: QuestionId, at: PagePosition) {
    const plan = row?.item?.plan;
    if (!row || !plan || open === null) return;
    void workspace.applyEdits(open, splitQuestion(plan, row.edits, question, at, nextQuestionId(row.edits)));
  }

  // Marks a question by hand on the open paper, from a point to the next question; it gets an id of its own.
  function mark(at: PagePosition) {
    const plan = row?.item?.plan;
    if (!row || !plan || open === null) return;
    void workspace.applyEdits(open, markQuestion(plan, row.edits, at, nextQuestionId(row.edits)));
  }

  // Marks where a sub-part starts in a question marked by hand.
  function markPart(question: QuestionId, at: PagePosition) {
    const plan = row?.item?.plan;
    if (!row || !plan || open === null) return;
    const edits = markSubPart(plan, row.edits, question, at);
    if (edits !== row.edits) void workspace.applyEdits(open, edits);
  }

  function rename(question: QuestionId, name: string) {
    if (!row || open === null) return;
    const edits = renameQuestion(row.edits, question, name);
    if (edits !== row.edits) void workspace.applyEdits(open, edits);
  }

  // Makes a skipped label match on the open paper a question, and selects it.
  function promote(candidate: RejectedCandidate) {
    const plan = row?.item?.plan;
    if (!row || !plan || open === null) return;
    const id = nextQuestionId(row.edits);
    const edits = promoteCandidate(plan, row.edits, candidate, id);
    if (edits === row.edits) return;
    void workspace.applyEdits(open, edits);
    workspace.selectQuestion(id);
  }

  // Edits live only in this page, so leaving or reloading it asks first.
  function warnBeforeLeaving(event: BeforeUnloadEvent) {
    if (!workspace.state.hasEdits) return;
    event.preventDefault();
    event.returnValue = '';
  }

  onDestroy(() => engine.terminate());
</script>

<svelte:window onbeforeunload={warnBeforeLeaving} />

{#snippet barChip()}
  <span class="chip-slot" bind:this={barChipSlot}>
    <RuleSetChip {menu} name={$workspace.ruleSet.name} bind:open={chipOpen} />
  </span>
{/snippet}
{#snippet setupChip()}
  <RuleSetChip {menu} name={$workspace.ruleSet.name} kind="big" />
{/snippet}
{#snippet settingsSheet()}
  <SettingsSheet options={$workspace.options} worksheets={$workspace.download.included} rebuilding={$workspace.rebuilding} onchange={setOptions} />
{/snippet}
{#snippet undoToast(name: string)}
  <div class="dock">
    <UndoToast
      {name}
      onundo={() => workspace.undo()}
      ondismiss={() => workspace.dismissUndo()}
      onpause={() => workspace.pauseUndo()}
      onresume={() => workspace.resumeUndo()}
    />
  </div>
{/snippet}

<!-- Rule Set mode takes over the window; the workspace stays as it was underneath. -->
<div class="shell" hidden={!!$menu.editing}>
  <TopBar
    chip={barChip}
    settings={settingsSheet}
    working={$workspace.screen !== 'setup'}
    download={$workspace.download}
    canAdd={!$workspace.progress}
    onadd={(files) => workspace.add(files)}
    ondownload={() => workspace.download()}
  />

  <input bind:this={replaceInput} type="file" accept="application/pdf,.pdf" hidden onchange={replaceOpenPaper} />

  {#if $workspace.screen === 'setup'}
    {#if $workspace.removed}
      <div class="float">{@render undoToast($workspace.removed.name)}</div>
    {/if}
    <SetupCard
      ruleSet={$workspace.ruleSet}
      chip={setupChip}
      options={$workspace.options}
      onoptions={setOptions}
      refusal={$workspace.refusal}
      onfiles={(files) => workspace.add(files)}
    />
  {:else if $workspace.screen === 'progress' && $workspace.progress}
    <ProgressCard
      rows={$workspace.rows}
      progress={$workspace.progress}
      downloadReason={$workspace.download.disabledReason}
      onopen={(i) => workspace.open(i)}
      oncancel={() => workspace.cancel()}
    />
  {:else}
    <div class="work" class:single>
      {#if !single}
        <BatchList
          rows={$workspace.rows}
          groups={$workspace.groups}
          counts={$workspace.counts}
          progress={$workspace.progress}
          {open}
          {downloadNote}
          onopen={(i) => workspace.open(i)}
          oncancel={() => workspace.cancel()}
        />
      {/if}
      {#if row && open !== null}
        <PaperPicker
          rows={$workspace.rows}
          groups={$workspace.groups}
          counts={$workspace.counts}
          {open}
          options={$workspace.options}
          {downloadNote}
          onopen={(i) => workspace.open(i)}
        />
        <div class="middle">
          {#if $workspace.refusal}
            <p class="bar-msg" role="alert">{$workspace.refusal}</p>
          {/if}
          <PageCanvas
            {row}
            view={$workspace.selection.view}
            question={$workspace.selection.question}
            ruleSetName={$workspace.ruleSet.name}
            readyCount={$workspace.counts.ready}
            onview={(v) => workspace.showView(v)}
            onselect={(q) => workspace.selectQuestion(q)}
            ondownload={() => workspace.downloadOne(open)}
            onmove={move}
            onsplit={split}
            onmark={mark}
            onmarkpart={markPart}
            onpromote={promote}
            onfailure={{
              replace: () => replaceInput?.click(),
              remove: () => workspace.remove(open),
              'other-rule-set': () => (chipOpen = true),
            }}
          />
          <!-- Docked in the flow, so neither one covers an action: under the canvas, or above it on phones. -->
          {#if $workspace.download.failed}
            <ZipFailure
              worksheets={$workspace.download.included}
              onretry={() => workspace.download()}
              onseparately={() => workspace.downloadSeparately()}
              ondismiss={() => workspace.dismissDownloadError()}
            />
          {/if}
          {#if $workspace.removed}
            {@render undoToast($workspace.removed.name)}
          {/if}
        </div>
        <PaperPanel
          {row}
          options={$workspace.options}
          worksheets={$workspace.download.included}
          rebuilding={$workspace.rebuilding}
          onoptions={setOptions}
          downloadNote={single ? downloadNote : null}
          question={$workspace.selection.question}
          onselect={(q) => workspace.selectQuestion(q)}
          onedit={edit}
          onrename={rename}
        />
      {/if}
    </div>
  {/if}
</div>

{#if $menu.message}
  <div class="notice" class:bad={$menu.message.tone === 'error'} role={$menu.message.tone === 'error' ? 'alert' : 'status'}>
    <p>{$menu.message.text}</p>
    <button type="button" onclick={() => menu.dismissMessage()}>Dismiss</button>
  </div>
{/if}

{#if $menu.dialog?.kind === 'import'}
  <ImportDialog {menu} dialog={$menu.dialog} />
{:else if $menu.dialog?.kind === 'delete'}
  <ConfirmDialog
    title="Delete “{$menu.dialog.name}”?"
    body="This can’t be undone. Papers already in the batch keep their worksheets until the batch runs again."
    confirm="Delete"
    danger
    onconfirm={() => menu.confirmDelete()}
    oncancel={() => menu.closeDialog()}
  />
{/if}

{#if $menu.editing}
  {#key $menu.editing.id}
    <RuleSetMode
      library={browserLibrary}
      editing={$menu.editing}
      onclose={closeRuleSetMode}
      papers={previewPapers($workspace.rows)}
      selected={row?.id ?? null}
    />
  {/key}
{/if}

{#if $workspace.rerun}
  <ConfirmDialog
    title="Re-run the batch with {$workspace.rerun.ruleSet.name}?"
    body="All {$workspace.rerun.papers} papers run again with the new rule set. Your edits in the editor will be discarded."
    confirm="Re-run batch"
    onconfirm={() => workspace.confirmRerun()}
    oncancel={() => workspace.cancelRerun()}
  />
{/if}

<style>
  .shell {
    height: 100vh;
    height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  .shell[hidden] {
    display: none;
  }
  .chip-slot {
    display: contents;
  }
  .work {
    flex: 1;
    display: grid;
    grid-template-columns: 264px minmax(0, 1fr) 280px;
    /* One row that fills the shell, so the canvas scrolls inside it and the page itself never scrolls. */
    grid-template-rows: minmax(0, 1fr);
    min-height: 0;
  }
  /* A batch of one folds the list away, so its pages fill the canvas. */
  .work.single {
    grid-template-columns: minmax(0, 1fr) 280px;
  }
  .middle {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
  .middle > :global(.editor) {
    flex: 1;
  }
  .bar-msg {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 0;
    padding: 12px var(--space-2);
    background: var(--danger-soft);
    color: var(--danger);
    border-bottom: 1px solid var(--line);
    font-size: 14px;
  }
  .notice {
    position: fixed;
    left: 50%;
    bottom: var(--space-3);
    z-index: 50;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 12px;
    width: max-content;
    max-width: calc(100% - var(--space-4));
    padding: 10px 10px 10px var(--space-2);
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--e3);
    font-size: 14px;
  }
  .notice p {
    margin: 0;
  }
  .notice.bad p {
    color: var(--danger);
  }
  .dock {
    display: flex;
    justify-content: center;
    padding: 0 var(--space-2) var(--space-2);
  }
  /* On the set-up card, after the last paper is removed, the toast floats at the bottom. */
  .float {
    position: fixed;
    left: 0;
    right: 0;
    bottom: var(--space-2);
    z-index: 2;
  }
  @media (max-width: 75rem) {
    .work {
      grid-template-columns: 240px minmax(0, 1fr) 256px;
    }
    .work.single {
      grid-template-columns: minmax(0, 1fr) 256px;
    }
  }
  /* Narrow screens stack the columns. */
  @media (max-width: 52rem) {
    .work,
    .work.single {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto;
      overflow: auto;
    }
  }
  /* Phones: the page itself scrolls, so the read-only preview flows at full height. The batch list
     folds into the paper picker, and the settings move to a sheet. */
  @media (max-width: 40rem) {
    .shell {
      height: auto;
      min-height: 100dvh;
    }
    .work,
    .work.single {
      display: flex;
      flex-direction: column;
      flex: 1 0 auto;
      overflow: visible;
    }
    .work > :global(.files),
    .work > :global(.inspector) {
      display: none;
    }
    .middle > :global(.zipbar),
    .dock {
      order: -1;
    }
    .dock {
      padding: var(--space-1) var(--space-1) 0;
    }
    .dock > :global(*) {
      flex: 1;
    }
  }
</style>
