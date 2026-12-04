<script lang="ts">
  import type { RuleSet } from '../../engine';
  import type { RuleSetLibrary } from '../../ruleSets/library';
  import { editorSections } from './sections';

  interface Props {
    library: RuleSetLibrary;
    // The student's own Rule Set being edited.
    id: string;
    onSaved: (ruleSet: RuleSet) => void;
    onCancel: () => void;
  }

  let { library, id, onSaved, onCancel }: Props = $props();

  // Working copy saved on Save; reading `id` once is fine, as the editor is re-created per Rule Set.
  // svelte-ignore state_referenced_locally
  let draft = $state(structuredClone(library.get(id)!.ruleSet));
  const errors = $derived(library.validate(id, $state.snapshot(draft) as RuleSet));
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
    <Section bind:ruleSet={draft} {errors} />
  {/each}

  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}
  <div class="actions">
    <button type="submit" disabled={errors.length > 0}>Save</button>
    <button type="button" onclick={onCancel}>Cancel</button>
    {#if errors.length}
      <span class="hint">Fix the {errors.length === 1 ? 'error' : 'errors'} above to save.</span>
    {/if}
  </div>
</form>

<style>
  .editor {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-2);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--raised);
    box-shadow: var(--e2);
  }
  .editor :global(fieldset) {
    margin: 0;
  }
  .editor :global(label) {
    display: block;
    margin: var(--space-1) 0;
  }
  .editor :global(label.inline) {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    margin-right: var(--space-2);
  }
  .editor :global(input:not([type='checkbox']):not([type='radio'])),
  .editor :global(select) {
    display: block;
    margin-top: var(--space-half);
  }
  .editor :global(input:not([type='checkbox']):not([type='radio'])) {
    width: 100%;
  }
  .editor :global(small) {
    display: block;
    color: var(--muted);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    align-items: center;
  }
  .hint {
    color: var(--muted);
  }
  .error {
    margin: 0;
    color: var(--danger);
  }
</style>
