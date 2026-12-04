<script lang="ts">
  import { Dialog } from 'bits-ui';
  import type { ImportDialog, RuleSetMenu } from '../../workspace';
  import RuleSetSummary from '../ruleSets/RuleSetSummary.svelte';
  import { takeFiles } from '../files';

  interface Props {
    menu: RuleSetMenu;
    dialog: ImportDialog;
  }

  let { menu, dialog }: Props = $props();

  let pasted = $state('');

  async function onPickFile(event: Event) {
    const [file] = takeFiles(event);
    if (file) await menu.readImport(await file.text());
  }

  const title = $derived(!dialog.incoming ? 'Import a rule set' : dialog.shared ? 'A rule set was shared with you' : 'Import this rule set?');
</script>

<Dialog.Root open={true} onOpenChange={(open) => !open && menu.closeDialog()}>
  <Dialog.Portal>
    <Dialog.Overlay class="scrim" />
    <Dialog.Content class="dialog import">
      <Dialog.Title class="dialog-title">{title}</Dialog.Title>
      {#if dialog.incoming}
        <Dialog.Description class="dialog-body">
          {#if dialog.clash}
            You already have a rule set called “{dialog.clash.name}”.
            {dialog.clash.canReplace ? 'Keep both, or replace yours with this one?' : 'That one is a starter, so this one is saved as “' + dialog.clash.keepBothName + '”.'}
          {:else}
            Save your own copy of “{dialog.incoming.name}” to use it on your papers.
          {/if}
        </Dialog.Description>
        <div class="summary">
          <RuleSetSummary ruleSet={dialog.incoming} />
        </div>
        {#if dialog.error}
          <p class="error" role="alert">{dialog.error}</p>
        {/if}
        <div class="dialog-acts">
          <Dialog.Close>Cancel</Dialog.Close>
          {#if dialog.clash?.canReplace}
            <button type="button" onclick={() => menu.saveImport('replace')}>Replace mine</button>
            <button type="button" class="btn" onclick={() => menu.saveImport('keep-both')}>Keep both</button>
          {:else}
            <button type="button" class="btn" onclick={() => menu.saveImport('keep-both')}>Save my copy</button>
          {/if}
        </div>
      {:else}
        <Dialog.Description class="dialog-body">Pick a rule set file, or paste a share link or a rule set file’s contents.</Dialog.Description>
        <label class="field">
          Rule set file (.margin.json)
          <input type="file" accept=".json,application/json" onchange={onPickFile} />
        </label>
        <label class="field">
          Share link or file contents
          <textarea rows="4" bind:value={pasted}></textarea>
        </label>
        {#if dialog.error}
          <p class="error" role="alert">{dialog.error}</p>
        {/if}
        <div class="dialog-acts">
          <Dialog.Close>Cancel</Dialog.Close>
          <button type="button" class="btn" disabled={!pasted.trim()} onclick={() => menu.readImport(pasted)}>Import</button>
        </div>
      {/if}
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>

<style>
  .summary {
    margin-bottom: var(--space-3);
    font-size: 14px;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--space-half);
    margin-bottom: var(--space-2);
    font-size: 14px;
    font-weight: 600;
  }
  .field textarea {
    width: 100%;
    box-sizing: border-box;
  }
  .error {
    margin: 0 0 var(--space-2);
    color: var(--danger);
    font-size: 14px;
  }
</style>
