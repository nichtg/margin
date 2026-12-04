<script lang="ts">
  import { onMount } from 'svelte';
  import type { RuleSet } from '../../engine';
  import type { RuleSetLibrary } from '../../ruleSets/library';
  import type { Editing } from '../../workspace';
  import Icon from '../Icon.svelte';
  import RuleFields from './RuleFields.svelte';
  import RulePreview from './RulePreview.svelte';
  import type { SampleRun } from './sections/types';

  interface Props {
    library: RuleSetLibrary;
    editing: Editing;
    // Rule Set mode closed: `saved` is true once the draft is saved to the library.
    onclose: (saved: boolean) => void;
  }

  let { library, editing, onclose }: Props = $props();

  // Rule Set mode is created per edit, so reading `editing` once is fine.
  // svelte-ignore state_referenced_locally
  const entry = library.get(editing.id)!;
  let draft = $state(structuredClone(entry.ruleSet));
  const errors = $derived(library.validate(entry.id, $state.snapshot(draft) as RuleSet));
  let saveError = $state('');
  let sample = $state.raw<SampleRun>({ plan: null, heights: [] });
  let heading = $state<HTMLElement>();

  onMount(() => heading?.focus());

  function done() {
    try {
      library.save(entry.id, $state.snapshot(draft) as RuleSet);
      onclose(true);
    } catch (e) {
      saveError = e instanceof Error ? e.message : String(e);
    }
  }
</script>

<main class="mode" aria-label="Edit “{entry.ruleSet.name}”">
  <header class="bar">
    <div class="title">
      <span class="label">Editing rule set</span>
      <h1 bind:this={heading} tabindex="-1">{draft.name.trim() || 'Untitled rule set'}</h1>
    </div>
    <div class="grow"></div>
    {#if errors.length}
      <span class="hint" id="done-why">Fix the sections marked “Needs a fix” to save.</span>
    {/if}
    {#if saveError}
      <span class="hint bad" role="alert">{saveError}</span>
    {/if}
    <button type="button" onclick={() => onclose(false)}>Cancel</button>
    <button type="button" class="btn small" disabled={errors.length > 0} aria-describedby={errors.length ? 'done-why' : undefined} onclick={done}>
      <Icon name="check" size={18} />Done
    </button>
  </header>
  <div class="body">
    <aside class="side" aria-label="Rule set settings">
      <RuleFields bind:ruleSet={draft} {errors} {sample} />
    </aside>
    <section class="stage" aria-label="Preview">
      <RulePreview bind:ruleSet={draft} {errors} onrun={(run) => (sample = run)} />
    </section>
  </div>
  <div class="phone-block">
    <Icon name="monitor" size={28} />
    <h2>Editing rule sets needs a larger screen</h2>
    <p>Open Margin on a tablet or computer to change this rule set. You can still pick, import and share rule sets here.</p>
    <button type="button" onclick={() => onclose(false)}><Icon name="arrow-left" size={18} />Back</button>
  </div>
</main>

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
    box-shadow: var(--e1);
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
    overflow: auto;
    background: var(--surface);
    border-right: 1px solid var(--line);
  }
  .stage {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: var(--sunken);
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
