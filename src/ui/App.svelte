<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { moveBoundary, nextQuestionId, promoteCandidate, stepBoundary, type Edge, type StepDirection } from '../engine/boundaries';
  import { markQuestion, markSubPart, renameQuestion } from '../engine/handMarks';
  import { editQuestion } from '../engine/editorEdits';
  import type { EditorEdits, PagePosition, Plan, QuestionEdit, QuestionId, RejectedCandidate, WorksheetOptions } from '../engine';
  import { receiveSampleRequest, receiveShareLink } from '../workspace';
  import { optionsFrom } from '../ruleSets/starters';
  import { EngineClient } from '../worker/engineClient';
  import { previewPapers, RuleSetMenu, Workspace } from '../workspace';
  import { MEDIA } from './breakpoints';
  import ConfirmDialog from './dialogs/ConfirmDialog.svelte';
  import { isUndoShortcut, removedNotice, type QuestionToolbar, type Tool } from './editor/editor';
  import QuestionDock from './editor/QuestionDock.svelte';
  import { download, takeFiles } from './files';
  import { browserLibrary, browserStore } from './ruleSets/browserLibrary';
  import { samplePaperSource } from './ruleSets/samplePaper';
  import RuleSetMode from './ruleSets/RuleSetMode.svelte';
  import ImportDialog from './workspace/ImportDialog.svelte';
  import RuleSetChip from './workspace/RuleSetChip.svelte';
  import BatchList from './workspace/BatchList.svelte';
  import PageCanvas from './workspace/PageCanvas.svelte';
  import PaperPanel from './workspace/PaperPanel.svelte';
  import PaperPicker from './workspace/PaperPicker.svelte';
  import SettingsSheet from './workspace/SettingsSheet.svelte';
  import DownloadBar from './workspace/DownloadBar.svelte';
  import SetupBatch from './workspace/SetupBatch.svelte';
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
    build: (bytes, request) => engine.build(bytes, request),
  });
  const firstRuleSet = menu.state.current!.ruleSet;
  const workspace = new Workspace({
    build: (bytes, request) => engine.build(bytes, request),
    save,
    ruleSet: firstRuleSet,
    options: optionsFrom(firstRuleSet),
  });
  menu.connect(workspace);

  const setOptions = (options: WorksheetOptions) => workspace.setOptions(options);

  let chipOpen = $state(false);
  let chipSlot = $state<HTMLElement>();
  let settingsOpen = $state(false);
  let tool = $state<Tool>('select');
  let follow = $state<Edge | null>(null);
  let dockHeight = $state(0);

  $effect(() => {
    if ($menu.editing || $menu.dialog) settingsOpen = false;
  });

  let wasEditing = false;
  $effect(() => {
    const editing = !!$menu.editing;
    if (wasEditing && !editing) void tick().then(() => chipSlot?.querySelector('button')?.focus());
    wasEditing = editing;
  });

  function toggleMove() {
    follow = null;
    tool = tool === 'move' ? 'select' : 'move';
    if (workspace.state.selection.view !== 'source') workspace.showView('source');
  }

  const EDITOR_ENTRY = { margin: 'editor' };
  const inEditor = $derived($workspace.screen === 'workspace');

  $effect(() => {
    const entered = history.state?.margin === EDITOR_ENTRY.margin;
    if (inEditor && !entered) history.pushState(EDITOR_ENTRY, '', location.href);
    else if (!inEditor && entered) history.back();
  });

  function askBeforeGoingBack() {
    if (!inEditor) return;
    history.pushState(EDITOR_ENTRY, '', location.href);
    workspace.askStartOver();
  }

  let cleared = $state(false);

  function startOver() {
    cleared = true;
    workspace.startOver();
  }

  onMount(async () => {
    const replace = (url: string) => history.replaceState(history.state, '', url);
    if (receiveSampleRequest({ href: location.href, replace })) void workspace.add([samplePaperSource]);
    menu.receive(await receiveShareLink({ href: location.href, replace }));
  });

  const open = $derived($workspace.selection.paper);
  const row = $derived(open === null ? null : $workspace.rows[open]);
  const downloadNote = $derived($workspace.download.disabledReason ?? $workspace.download.skipLine);
  const single = $derived($workspace.rows.length === 1);
  const plan = $derived(row?.item?.plan?.layout && row.status !== 'cant-open' ? row.item.plan : null);
  const selected = $derived(plan?.questions.find((q) => q.id === $workspace.selection.question) ?? null);

  let replaceInput = $state<HTMLInputElement>();
  function replaceOpenPaper(event: Event) {
    const [file] = takeFiles(event);
    if (file && open !== null) void workspace.replace(open, file);
  }

  function edit(question: QuestionId, change: QuestionEdit) {
    const plan = row?.item?.plan;
    if (!row || !plan || open === null) return;
    void workspace.applyEdits(open, editQuestion(plan, row.edits, question, change));
  }

  function stepped(edge: Edge, direction: StepDirection) {
    if (!row || !plan || !selected) return null;
    const edits = stepBoundary(plan, row.edits, { id: selected.id, edge, direction });
    return edits === row.edits ? null : edits;
  }

  const canStep = (edge: Edge, direction: StepDirection) => stepped(edge, direction) !== null;

  function step(edge: Edge, direction: StepDirection) {
    const edits = stepped(edge, direction);
    if (!edits || !plan || open === null) return;
    follow = edge;
    applyBoundaryEdits(open, plan, edits);
  }

  function move(question: QuestionId, edge: Edge, to: PagePosition): boolean {
    const plan = row?.item?.plan;
    if (!row || !plan || open === null) return false;
    const edits = moveBoundary(plan, row.edits, { id: question, edge, to });
    if (edits === row.edits) return false;
    applyBoundaryEdits(open, plan, edits);
    return true;
  }

  const JOIN_NOTICE_MS = 4000;
  let joinNotice = $state<string | null>(null);
  let joinNoticeTimer: ReturnType<typeof setTimeout> | undefined;

  function showJoinNotice(notice: string | null) {
    clearTimeout(joinNoticeTimer);
    joinNotice = notice;
    if (notice) joinNoticeTimer = setTimeout(() => (joinNotice = null), JOIN_NOTICE_MS);
  }

  const selectedQuestion = $derived($workspace.selection.question);

  $effect(() => {
    void [open, selectedQuestion, tool];
    showJoinNotice(null);
  });

  function applyBoundaryEdits(paper: number, before: Plan, edits: EditorEdits) {
    showJoinNotice(removedNotice(before, edits));
    void workspace.applyEdits(paper, edits);
  }

  function undoEdit(paper: number) {
    showJoinNotice(null);
    void workspace.undoEdit(paper);
  }

  function mark(at: PagePosition) {
    const plan = row?.item?.plan;
    if (!row || !plan || open === null) return;
    void workspace.applyEdits(open, markQuestion(plan, row.edits, at, nextQuestionId(row.edits)));
  }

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

  function promote(candidate: RejectedCandidate) {
    const plan = row?.item?.plan;
    if (!row || !plan || open === null) return;
    const id = nextQuestionId(row.edits);
    const edits = promoteCandidate(plan, row.edits, candidate, id);
    if (edits === row.edits) return;
    void workspace.applyEdits(open, edits);
    workspace.selectQuestion(id);
  }

  const narrowEditor = new MediaQuery(MEDIA.narrowEditor);

  const toolbar: QuestionToolbar = $derived({
    toolsHidden: narrowEditor.current && $workspace.selection.view !== 'source',
    behindRuleSetEditor: !!$menu.editing,
    moving: tool === 'move',
    onmove: toggleMove,
    canStep,
    onstep: step,
    onundo: $workspace.canUndoEdit && open !== null ? () => undoEdit(open) : undefined,
    onlooksright: () => {
      if (open !== null) workspace.looksRight(open);
    },
  });

  function undoEditByShortcut(event: KeyboardEvent) {
    if (open === null || menu.state.editing || workspace.state.removed || !isUndoShortcut(event)) return;
    event.preventDefault();
    undoEdit(open);
  }

  function warnBeforeLeaving(event: BeforeUnloadEvent) {
    if (workspace.state.rows.length === 0 && !menu.state.editing?.dirty) return;
    event.preventDefault();
    event.returnValue = '';
  }

  onDestroy(() => {
    clearTimeout(joinNoticeTimer);
    engine.terminate();
  });
</script>

<svelte:window onbeforeunload={warnBeforeLeaving} onpopstate={askBeforeGoingBack} onkeydown={undoEditByShortcut} />

{#snippet panelChip()}
  <span class="chip-slot" bind:this={chipSlot}>
    <RuleSetChip {menu} name={$workspace.ruleSet.name} bind:open={chipOpen} />
  </span>
{/snippet}
{#snippet sheetChip()}
  <RuleSetChip {menu} name={$workspace.ruleSet.name} />
{/snippet}
{#snippet setupChip()}
  <RuleSetChip {menu} name={$workspace.ruleSet.name} kind="picker" />
{/snippet}
{#snippet setupBatch()}
  <SetupBatch
    rows={$workspace.rows}
    counts={$workspace.counts}
    canAdd={!$workspace.progress}
    message={$workspace.message}
    onadd={(files) => workspace.add(files)}
    onopen={(i) => workspace.open(i)}
    onremove={(i) => workspace.remove(i)}
    ondismiss={() => workspace.dismissMessage()}
  />
{/snippet}
{#snippet settingsSheet()}
  <SettingsSheet
    bind:open={settingsOpen}
    options={$workspace.options}
    worksheets={$workspace.download.included}
    rebuilding={$workspace.rebuilding}
    onchange={setOptions}
    ruleSet={sheetChip}
  />
{/snippet}
{#snippet setupFoot()}
  <DownloadBar download={$workspace.download} ondownload={() => workspace.download()} notice={$workspace.removed ? undoToast : undefined} />
{/snippet}

{#snippet undoToast()}
  {#if $workspace.removed}
    <UndoToast
      name={$workspace.removed.name}
      onundo={() => workspace.undo()}
      ondismiss={() => workspace.dismissUndo()}
      onpause={() => workspace.pauseUndo()}
      onresume={() => workspace.resumeUndo()}
    />
  {/if}
{/snippet}

<div class="shell" class:editing={inEditor} hidden={!!$menu.editing}>
  <TopBar
    settings={settingsSheet}
    batchStarted={$workspace.screen !== 'setup'}
    download={$workspace.download}
    canAdd={!$workspace.progress}
    onadd={(files) => workspace.add(files)}
    ondownload={() => workspace.download()}
  />

  <input bind:this={replaceInput} type="file" accept="application/pdf,.pdf" hidden onchange={replaceOpenPaper} />

  {#if $workspace.screen === 'setup'}
    {#if $workspace.removed && !$workspace.rows.length}
      <div class="float">{@render undoToast()}</div>
    {/if}
    <SetupCard
      ruleSet={$workspace.ruleSet}
      chip={setupChip}
      batch={$workspace.rows.length ? setupBatch : undefined}
      foot={$workspace.rows.length ? setupFoot : undefined}
      onedit={() => menu.edit()}
      options={$workspace.options}
      onoptions={setOptions}
      changed={$workspace.changed}
      onreset={(setting) => workspace.reset(setting)}
      refusal={$workspace.refusal}
      onfiles={(files) => workspace.add(files)}
      focusChoose={cleared}
    />
    {#if $workspace.rows.length && $workspace.download.failed}
      <ZipFailure
        worksheets={$workspace.download.included}
        onretry={() => workspace.download()}
        onseparately={() => workspace.downloadSeparately()}
        ondismiss={() => workspace.dismissDownloadError()}
      />
    {/if}
  {:else}
    <div class="work" class:single style:--dock-height="{dockHeight}px">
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
          {#if $workspace.message}
            <div class="rerun-msg" role="status">
              <p>{$workspace.message}</p>
              <button type="button" onclick={() => workspace.dismissMessage()}>Dismiss</button>
            </div>
          {/if}
          <PageCanvas
            {row}
            bind:tool
            view={$workspace.selection.view}
            question={$workspace.selection.question}
            keepSelection={toolbar.toolsHidden}
            ruleSetName={$workspace.ruleSet.name}
            readyCount={$workspace.counts.ready}
            onview={(v) => workspace.showView(v)}
            onselect={(q) => workspace.selectQuestion(q)}
            ondownload={() => workspace.downloadOne(open)}
            onmove={move}
            onmark={mark}
            onmarkpart={markPart}
            onpromote={promote}
            {follow}
            {joinNotice}
            onfailure={{
              replace: () => replaceInput?.click(),
              remove: () => workspace.remove(open),
              'other-rule-set': () => (chipOpen = true),
            }}
          />
          {#if $workspace.download.failed}
            <ZipFailure
              worksheets={$workspace.download.included}
              onretry={() => workspace.download()}
              onseparately={() => workspace.downloadSeparately()}
              ondismiss={() => workspace.dismissDownloadError()}
            />
          {/if}
          {#if $workspace.removed}
            <div class="dock">{@render undoToast()}</div>
          {/if}
        </div>
        <PaperPanel
          {row}
          options={$workspace.options}
          worksheets={$workspace.download.included}
          rebuilding={$workspace.rebuilding}
          onoptions={setOptions}
          ruleSet={panelChip}
          {toolbar}
          downloadNote={single ? downloadNote : null}
          question={$workspace.selection.question}
          onselect={(q) => workspace.selectQuestion(q)}
          onedit={edit}
          onrename={rename}
        />
        {#if plan?.questions.length}
          <div class="qdock-slot" bind:clientHeight={dockHeight}>
            <QuestionDock
              {plan}
              question={selected}
              rebuilding={row.rebuilding}
              {toolbar}
              onsubparts={(subPartSplits) => selected && edit(selected.id, { subPartSplits })}
              ondiscard={(discarded) => selected && edit(selected.id, { discarded })}
              onselect={(q) => workspace.selectQuestion(q)}
              needsCheck={row.status === 'worksheet-needs-check'}
            />
          </div>
        {/if}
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
      {menu}
      editing={$menu.editing}
      papers={previewPapers($workspace.rows)}
      selected={row?.id ?? null}
    />
  {/key}
{/if}

{#if $workspace.startOver}
  <ConfirmDialog
    title="Start over?"
    body={$workspace.startOver}
    cancel="Keep working"
    confirm="Clear and go back"
    danger
    onconfirm={startOver}
    oncancel={() => workspace.keepWorking()}
  />
{/if}

{#if $workspace.rerun}
  <ConfirmDialog
    title="Re-run the batch with {$workspace.rerun.ruleSet.name}?"
    body="All {$workspace.rerun.papers} papers run again with the new rule set. Your edits in the question editor will be discarded."
    confirm="Re-run batch"
    danger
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
  .qdock-slot {
    display: none;
  }
  .work {
    flex: 1;
    display: grid;
    grid-template-columns: 264px minmax(0, 1fr) 280px;
    grid-template-rows: minmax(0, 1fr);
    min-height: 0;
  }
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
  .rerun-msg {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: var(--space-1) var(--space-2);
    background: var(--sunken);
    border-bottom: 1px solid var(--line);
    font-size: 14px;
  }
  .rerun-msg p {
    margin: 0;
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
  .float {
    position: fixed;
    left: var(--space-3);
    bottom: var(--space-3);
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
  @media (max-width: 56.25rem) {
    .shell.editing {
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
    .work {
      padding-bottom: var(--dock-height);
    }
    .middle {
      flex: 1 0 auto;
    }
    .qdock-slot {
      display: block;
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 3;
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
  @media (max-width: 40rem) {
    .shell {
      height: auto;
      min-height: 100dvh;
    }
    .float {
      left: var(--space-1);
      right: var(--space-1);
      bottom: var(--space-1);
    }
  }
</style>
