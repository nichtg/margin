<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte';
  import type { WorksheetOptions } from '../engine';
  import { receiveShareLink } from '../ruleSets/shareLinkArrival';
  import { optionsFrom } from '../ruleSets/starters';
  import { EngineClient } from '../worker/engineClient';
  import { RuleSetMenu, Workspace } from '../workspace';
  import Icon from './Icon.svelte';
  import ConfirmDialog from './dialogs/ConfirmDialog.svelte';
  import { download } from './files';
  import { browserLibrary, browserStore } from './ruleSets/browserLibrary';
  import ImportDialog from './workspace/ImportDialog.svelte';
  import RuleSetChip from './workspace/RuleSetChip.svelte';
  import RuleSetEditorDialog from './workspace/RuleSetEditorDialog.svelte';
  import BatchList from './workspace/BatchList.svelte';
  import PageCanvas from './workspace/PageCanvas.svelte';
  import PaperPanel from './workspace/PaperPanel.svelte';
  import ProgressCard from './workspace/ProgressCard.svelte';
  import SetupCard from './workspace/SetupCard.svelte';
  import TopBar from './workspace/TopBar.svelte';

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

  // Batch settings as the form edits them; the workspace resets them when the rule set changes.
  let batchOptions = $state<WorksheetOptions>(optionsFrom(firstRuleSet));
  const modelOptions = $derived($workspace.options);
  $effect(() => {
    const options = modelOptions;
    untrack(() => (batchOptions = { ...options }));
  });
  $effect(() => workspace.setOptions($state.snapshot(batchOptions)));

  let chipOpen = $state(false);

  // Opening a Share Link offers its rule set, then drops it from the address bar.
  onMount(async () => {
    menu.receive(await receiveShareLink({ href: location.href, replace: (url) => history.replaceState(history.state, '', url) }));
  });

  const open = $derived($workspace.selection.paper);
  const row = $derived(open === null ? null : $workspace.rows[open]);
  const downloadNote = $derived($workspace.download.disabledReason ?? $workspace.download.skipLine);
  const single = $derived($workspace.rows.length === 1);

  onDestroy(() => engine.terminate());
</script>

{#snippet barChip()}
  <RuleSetChip {menu} name={$workspace.ruleSet.name} bind:open={chipOpen} />
{/snippet}
{#snippet setupChip()}
  <RuleSetChip {menu} name={$workspace.ruleSet.name} kind="big" />
{/snippet}

<div class="shell">
  <TopBar
    chip={barChip}
    working={$workspace.screen !== 'setup'}
    download={$workspace.download}
    canAdd={!$workspace.progress}
    onadd={(files) => workspace.add(files)}
    ondownload={() => workspace.download()}
  />

  {#if $workspace.screen === 'setup'}
    <SetupCard ruleSet={$workspace.ruleSet} chip={setupChip} bind:options={batchOptions} refusal={$workspace.refusal} onfiles={(files) => workspace.add(files)} />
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
          counts={$workspace.counts}
          progress={$workspace.progress}
          {open}
          {downloadNote}
          onopen={(i) => workspace.open(i)}
          oncancel={() => workspace.cancel()}
        />
      {/if}
      {#if row && open !== null}
        <div class="middle">
          {#if $workspace.refusal}
            <p class="bar-msg" role="alert">{$workspace.refusal}</p>
          {/if}
          {#if $workspace.download.failed}
            <div class="bar-msg zip" role="alert">
              <Icon name="alert" size={18} />
              <p>Couldn’t make the ZIP file. Your worksheets are fine, so try again.</p>
              <button type="button" class="btn small" onclick={() => workspace.download()}>Try again</button>
              <button type="button" onclick={() => workspace.dismissDownloadError()}>Dismiss</button>
            </div>
          {/if}
          <PageCanvas
            {row}
            view={$workspace.selection.view}
            onview={(v) => workspace.showView(v)}
            onedits={(edits) => workspace.applyEdits(open, edits)}
            ontryanother={() => (chipOpen = true)}
            ondownload={() => workspace.downloadOne(open)}
          />
        </div>
        <PaperPanel {row} options={$workspace.options} downloadNote={single ? downloadNote : null} />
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
  <RuleSetEditorDialog {menu} library={browserLibrary} editing={$menu.editing} />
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
  .zip p {
    flex: 1;
    margin: 0;
    color: var(--ink);
  }
  @media (max-width: 75rem) {
    .work {
      grid-template-columns: 240px minmax(0, 1fr) 256px;
    }
    .work.single {
      grid-template-columns: minmax(0, 1fr) 256px;
    }
  }
  /* Narrow screens stack the columns; the phone layout comes later. */
  @media (max-width: 52rem) {
    .work,
    .work.single {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto;
      overflow: auto;
    }
  }
</style>
