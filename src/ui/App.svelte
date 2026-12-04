<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import type { RuleSet, WorksheetOptions } from '../engine';
  import { optionsFrom, starterRuleSets } from '../ruleSets/starters';
  import { EngineClient } from '../worker/engineClient';
  import { Workspace } from '../workspace';
  import { download, takeFiles } from './files';
  import BatchList from './workspace/BatchList.svelte';
  import PageCanvas from './workspace/PageCanvas.svelte';
  import PaperPanel from './workspace/PaperPanel.svelte';
  import ProgressCard from './workspace/ProgressCard.svelte';
  import SetupCard from './workspace/SetupCard.svelte';
  import TopBar from './workspace/TopBar.svelte';
  import UndoToast from './workspace/UndoToast.svelte';
  import ZipFailure from './workspace/ZipFailure.svelte';

  const engine = new EngineClient();

  let chosenRuleSet = $state.raw<RuleSet>(starterRuleSets[0]);

  const workspace = new Workspace({
    build: (bytes, r) => engine.build(bytes, r.ruleSet, r.options, r.edits, r.plan),
    save: (file) => download(file.bytes, file.type, file.name),
    ruleSet: starterRuleSets[0],
    options: optionsFrom(starterRuleSets[0]),
  });
  $effect(() => workspace.setRuleSet(chosenRuleSet));
  // Batch settings reset to the rule set's defaults whenever another rule set is chosen.
  // Working space style is a batch setting only, so it is kept.
  $effect(() => {
    const defaults = optionsFrom(chosenRuleSet);
    untrack(() => workspace.setOptions({ ...defaults, workingSpaceStyle: workspace.state.options.workingSpaceStyle }));
  });
  const setOptions = (options: WorksheetOptions) => workspace.setOptions(options);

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

  onDestroy(() => engine.terminate());
</script>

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

<div class="shell">
  <TopBar
    ruleSetName={$workspace.ruleSet.name}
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
      bind:ruleSet={chosenRuleSet}
      options={$workspace.options}
      onoptions={setOptions}
      refusal={$workspace.refusal} onfiles={(files) => workspace.add(files)} />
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
        <div class="middle">
          {#if $workspace.refusal}
            <p class="bar-msg" role="alert">{$workspace.refusal}</p>
          {/if}
          <PageCanvas
            {row}
            view={$workspace.selection.view}
            ruleSetName={$workspace.ruleSet.name}
            readyCount={$workspace.counts.ready}
            onview={(v) => workspace.showView(v)}
            onedits={(edits) => workspace.applyEdits(open, edits)}
            ondownload={() => workspace.downloadOne(open)}
            onfailure={{
              mark: () => workspace.showView('source'),
              replace: () => replaceInput?.click(),
              remove: () => workspace.remove(open),
            }}
          />
          <!-- Docked under the canvas in the flow, so neither one covers an action. -->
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
        />
      {/if}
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
