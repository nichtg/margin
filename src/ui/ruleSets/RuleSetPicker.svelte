<script lang="ts">
  import type { RuleSet } from '../../engine';
  import type { RuleSetLibrary } from '../../ruleSets/library';
  import RuleSetEditor from './RuleSetEditor.svelte';

  interface Props {
    library: RuleSetLibrary;
    /** The chosen Rule Set, for processing a Batch. */
    ruleSet?: RuleSet;
    disabled?: boolean;
  }

  let { library, ruleSet = $bindable(), disabled = false }: Props = $props();

  const LAST_USED_KEY = 'margin.lastRuleSet';

  // Bumped after every change to the library, so the list re-reads it.
  let version = $state(0);
  const entries = $derived.by(() => {
    void version;
    return library.list();
  });
  let selectedId = $state(readLastUsed());
  const selected = $derived(entries.find((e) => e.id === selectedId) ?? entries[0]);
  /** The Rule Set open in the editor, and whether it was made just for this edit. */
  let editing = $state<{ id: string; fresh: boolean } | null>(null);
  let error = $state('');

  $effect(() => {
    ruleSet = selected.ruleSet;
    try {
      localStorage.setItem(LAST_USED_KEY, selected.id);
    } catch {
      // Remembering the choice is a nicety; ignore storage that refuses it.
    }
  });

  function readLastUsed(): string {
    try {
      return localStorage.getItem(LAST_USED_KEY) ?? '';
    } catch {
      return '';
    }
  }

  /** Run a library change, then refresh the list and report any failure. */
  function change(action: () => void) {
    error = '';
    try {
      action();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    version++;
  }

  function createNew() {
    change(() => {
      const entry = library.create('New Rule Set');
      selectedId = entry.id;
      editing = { id: entry.id, fresh: true };
    });
  }

  function copySelected() {
    change(() => {
      const entry = library.copy(selected.id);
      selectedId = entry.id;
      editing = { id: entry.id, fresh: true };
    });
  }

  function deleteSelected() {
    if (!confirm(`Delete the Rule Set "${selected.ruleSet.name}"? This cannot be undone.`)) return;
    change(() => {
      library.remove(selected.id);
      selectedId = '';
    });
  }

  function closeEditor(saved: boolean) {
    const closing = editing;
    editing = null;
    // Cancelling a brand-new Rule Set or copy leaves nothing behind.
    if (!saved && closing?.fresh) {
      change(() => {
        library.remove(closing.id);
        selectedId = '';
      });
    } else {
      version++;
    }
  }
</script>

<div class="picker">
  <label>
    Rule Set
    <select bind:value={selectedId} disabled={disabled || !!editing}>
      {#each entries as entry (entry.id)}
        <option value={entry.id} title={entry.ruleSet.description}>
          {entry.ruleSet.name}{entry.readOnly ? ' (starter)' : ''}
        </option>
      {/each}
    </select>
  </label>
  {#if !editing}
    <div class="actions">
      <button type="button" onclick={createNew} {disabled}>New</button>
      <button type="button" onclick={copySelected} {disabled}>Copy</button>
      {#if !selected.readOnly}
        <button type="button" onclick={() => (editing = { id: selected.id, fresh: false })} {disabled}>Edit</button>
        <button type="button" onclick={deleteSelected} {disabled}>Delete</button>
      {/if}
    </div>
  {/if}
  {#if selected.ruleSet.description && !editing}
    <p class="description">{selected.ruleSet.description}</p>
  {/if}
  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}
</div>

{#if editing}
  {#key editing.id}
    <RuleSetEditor
      {library}
      id={editing.id}
      onSaved={() => closeEditor(true)}
      onCancel={() => closeEditor(false)}
    />
  {/key}
{/if}

<style>
  .picker {
    margin-bottom: 1rem;
  }
  .picker select {
    display: block;
    margin-top: 0.25rem;
    font: inherit;
  }
  .actions {
    display: flex;
    gap: 0.5rem;
    margin-top: 0.5rem;
  }
  .description {
    margin: 0.5rem 0 0;
    color: #555;
  }
  .error {
    color: #b00020;
  }
</style>
