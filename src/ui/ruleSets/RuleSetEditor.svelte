<script lang="ts">
  import type { RuleSet } from '../../engine';
  import type { RuleSetLibrary } from '../../ruleSets/library';
  import { editorSections } from './sections';

  interface Props {
    library: RuleSetLibrary;
    /** The student's own Rule Set being edited. */
    id: string;
    onSaved: (ruleSet: RuleSet) => void;
    onCancel: () => void;
  }

  let { library, id, onSaved, onCancel }: Props = $props();

  // A working copy; nothing reaches the library until Save. The picker
  // re-creates the editor for a different Rule Set, so the first value is the one.
  // svelte-ignore state_referenced_locally
  let draft = $state(structuredClone(library.get(id)!.ruleSet));
  const problems = $derived(library.validate(id, $state.snapshot(draft) as RuleSet));
  let error = $state('');

  function save(event: SubmitEvent) {
    event.preventDefault();
    try {
      const saved = library.save(id, $state.snapshot(draft) as RuleSet);
      onSaved(saved.ruleSet);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }
</script>

<form class="editor" onsubmit={save}>
  {#each editorSections as Section, i (i)}
    <Section bind:ruleSet={draft} {problems} />
  {/each}

  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}
  <div class="actions">
    <button type="submit" disabled={problems.length > 0}>Save</button>
    <button type="button" onclick={onCancel}>Cancel</button>
    {#if problems.length}
      <span class="hint">Fix the {problems.length === 1 ? 'problem' : 'problems'} above to save.</span>
    {/if}
  </div>
</form>

<style>
  .editor {
    margin: 0 0 1rem;
    padding: 1rem;
    border: 1px solid #ccc;
    border-radius: 8px;
  }
  .editor :global(fieldset) {
    margin: 0 0 1rem;
    border: 1px solid #ddd;
    border-radius: 6px;
  }
  .editor :global(label) {
    display: block;
    margin: 0.5rem 0;
  }
  .editor :global(label.inline) {
    display: inline-block;
    margin-right: 1rem;
  }
  .editor :global(input:not([type='checkbox'])),
  .editor :global(select) {
    display: block;
    margin-top: 0.25rem;
    font: inherit;
  }
  .editor :global(input:not([type='checkbox'])) {
    width: 100%;
    box-sizing: border-box;
  }
  .editor :global(small) {
    display: block;
    color: #666;
  }
  .actions {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }
  .hint {
    color: #666;
  }
  .error {
    color: #b00020;
  }
</style>
