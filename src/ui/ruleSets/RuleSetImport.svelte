<script lang="ts">
  import type { RuleSet } from '../../engine';
  import { fromAny, fromFile } from '../../ruleSets/codec';
  import type { LibraryEntry, RuleSetLibrary } from '../../ruleSets/library';
  import RuleSetSummary from './RuleSetSummary.svelte';
  import { takeFiles } from '../files';

  interface Props {
    library: RuleSetLibrary;
    // A Rule Set already decoded (from a Share Link this page was opened with).
    shared?: RuleSet;
    onImported: (entry: LibraryEntry) => void;
    onCancel: () => void;
  }

  let { library, shared, onImported, onCancel }: Props = $props();

  // svelte-ignore state_referenced_locally
  let incoming = $state<RuleSet | undefined>(shared);
  let pasted = $state('');
  let error = $state('');
  let onNameTaken = $state<'keep-both' | 'replace'>('keep-both');
  const taken = $derived(incoming && library.findByName(incoming.name));

  async function read(decode: () => Promise<RuleSet> | RuleSet) {
    error = '';
    try {
      incoming = await decode();
      onNameTaken = 'keep-both';
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }

  function onPickFile(event: Event) {
    const [file] = takeFiles(event);
    if (file) read(async () => fromFile(await file.text()));
  }

  function save() {
    error = '';
    try {
      onImported(library.import($state.snapshot(incoming) as RuleSet, onNameTaken));
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }
</script>

<section class="import" aria-label="Import a Rule Set">
  {#if incoming}
    <h2>{shared ? 'A Rule Set was shared with you' : 'Import this Rule Set?'}</h2>
    <RuleSetSummary ruleSet={incoming} />
    {#if taken}
      <fieldset>
        <legend>You already have a Rule Set called "{taken.ruleSet.name}".</legend>
        <label>
          <input type="radio" bind:group={onNameTaken} value="keep-both" />
          Keep both (save this one as "{library.uniqueName(incoming.name.trim())}")
        </label>
        <label>
          <input type="radio" bind:group={onNameTaken} value="replace" disabled={taken.readOnly} />
          Replace mine{taken.readOnly ? ' (not possible: that one is a starter)' : ''}
        </label>
      </fieldset>
    {/if}
    <div class="actions">
      <button type="button" onclick={save}>Save my copy</button>
      <button type="button" onclick={onCancel}>Cancel</button>
    </div>
  {:else}
    <h2>Import a Rule Set</h2>
    <label>
      From a Rule Set File (.margin.json)
      <input type="file" accept=".json,application/json" onchange={onPickFile} />
    </label>
    <label>
      Or paste a Share Link or a Rule Set File's contents
      <textarea rows="4" bind:value={pasted}></textarea>
    </label>
    <div class="actions">
      <button type="button" onclick={() => read(() => fromAny(pasted))} disabled={!pasted.trim()}>Import</button>
      <button type="button" onclick={onCancel}>Cancel</button>
    </div>
  {/if}
  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}
</section>

<style>
  .import {
    padding: var(--space-2);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--raised);
    box-shadow: var(--e2);
  }
  h2 {
    margin: 0 0 var(--space-2);
    font-size: 20px;
  }
  label {
    display: block;
    margin-bottom: var(--space-2);
  }
  input[type='file'] {
    display: block;
    margin-top: var(--space-half);
  }
  textarea {
    display: block;
    width: 100%;
    margin-top: var(--space-half);
  }
  fieldset {
    margin: var(--space-2) 0 0;
  }
  fieldset label {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    margin: var(--space-half) 0;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    margin-top: var(--space-2);
  }
  .error {
    color: var(--danger);
  }
</style>
