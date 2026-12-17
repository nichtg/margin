<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import type { RuleSet, WorksheetOptions } from '../../engine';
  import type { BatchChanges, RuleSetSetting } from '../../workspace';
  import BatchSettings from '../BatchSettings.svelte';
  import Icon from '../Icon.svelte';
  import PrivacyNote from '../PrivacyNote.svelte';
  import { ruleSetCaption } from '../ruleSets/summaries';
  import DropZone from './DropZone.svelte';
  import SettingsTiles from './SettingsTiles.svelte';

  interface Props {
    ruleSet: RuleSet;
    chip?: Snippet;
    batch?: Snippet;
    foot?: Snippet;
    onedit: () => void;
    options: WorksheetOptions;
    onoptions: (options: WorksheetOptions) => void;
    changed?: BatchChanges;
    onreset?: (setting: RuleSetSetting) => void;
    settingsOpen?: boolean;
    refusal: string | null;
    onfiles: (files: File[]) => void;
    focusChoose?: boolean;
  }

  let { ruleSet, chip, batch, foot, onedit, options, onoptions, changed, onreset, settingsOpen = $bindable(false), refusal, onfiles, focusChoose = false }: Props = $props();

  const uid = $props.id();
  let settings = $state<HTMLElement>();
  let tiles = $state<HTMLButtonElement>();

  async function openSettings() {
    settingsOpen = true;
    await tick();
    settings?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')?.focus();
  }

  async function closeSettings() {
    settingsOpen = false;
    await tick();
    tiles?.focus();
  }
</script>

<main class="setup">
  <section class="card" aria-labelledby="{uid}-title">
    <h1 id="{uid}-title">Make worksheets</h1>

    <div class="rs">
      <span class="f-label rs-label">Rule set</span>
      <div class="picker">
        {#if chip}
          {@render chip()}
        {:else}
          <p class="rs-name">{ruleSet.name}</p>
        {/if}
      </div>
      <button type="button" class="link wide-only" onclick={onedit}><Icon name="edit" size={16} />Edit rule set</button>
      <p class="f-help rs-cap">{ruleSetCaption(ruleSet)}</p>
      <p class="no-edit phone-only"><Icon name="monitor" size={16} />Editing rule sets needs a larger screen</p>
    </div>

    {#if settingsOpen}
      <div class="settings" id="{uid}-settings" bind:this={settings}>
        <BatchSettings {options} onchange={onoptions} {changed} {onreset} />
        <div class="settings-foot">
          <p class="f-help applied">Changes apply as you make them.</p>
          <button type="button" class="done" onclick={closeSettings}>Done</button>
        </div>
      </div>
    {:else}
      <SettingsTiles {options} {changed} controls="{uid}-settings" onopen={openSettings} bind:ref={tiles} />
    {/if}

    {#if batch}
      {@render batch()}
    {:else}
      <DropZone style={options.workingSpaceStyle} {onfiles} {focusChoose} />
    {/if}
    {#if refusal}
      <p class="refusal" role="alert">{refusal}</p>
    {/if}
    <PrivacyNote />
    {@render foot?.()}
  </section>
</main>

<style>
  .setup {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: var(--space-4) var(--space-3) 0;
  }
  .card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 20px;
    width: min(46rem, 100%);
    margin: 0 auto var(--space-6);
    padding: 28px var(--space-4);
    border: 1.5px dashed color-mix(in srgb, var(--control) 55%, transparent);
    border-radius: var(--radius-sm);
    background: var(--grain), color-mix(in srgb, var(--paper) 55%, transparent);
    box-sizing: border-box;
  }
  h1 {
    margin: 0;
    font: 600 30px/1.15 var(--font-display);
    letter-spacing: -0.012em;
  }
  .rs {
    display: grid;
    grid-template-columns: auto minmax(0, 300px) minmax(0, 1fr);
    grid-template-areas:
      'label picker edit'
      '. cap cap'
      '. note note';
    align-items: center;
    gap: var(--space-half) 14px;
  }
  .rs-label {
    grid-area: label;
  }
  .picker {
    grid-area: picker;
    min-width: 0;
  }
  .rs-name {
    margin: 0;
    font: 600 15px/1.3 var(--font-ui);
  }
  .rs-cap {
    grid-area: cap;
    font-size: 14px;
    line-height: 20px;
  }
  .link {
    grid-area: edit;
    justify-self: start;
    gap: 6px;
    min-height: 44px;
    padding: 0 var(--space-1);
    border-color: transparent;
    background: transparent;
    box-shadow: none;
    color: var(--ink-2);
    font: 600 15px/1 var(--font-ui);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 4px;
  }
  .link :global(.icon) {
    color: var(--muted);
  }
  .link:active {
    background: color-mix(in srgb, var(--line) 50%, transparent);
    box-shadow: none;
  }
  @media (hover: hover) {
    .link:hover:not(:disabled) {
      border-color: transparent;
      background: transparent;
      box-shadow: none;
      color: var(--ink);
      text-decoration-color: var(--ink-2);
      transform: none;
    }
  }
  .settings {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-2) 0;
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
  }
  .settings-foot {
    display: flex;
    align-items: center;
    gap: 14px;
    padding-top: 14px;
    border-top: 1px solid var(--line);
  }
  .applied {
    flex: 1;
    min-width: 0;
    font-size: 14px;
    line-height: 20px;
  }
  .done {
    min-height: 44px;
    padding: 0 22px;
    font-weight: 600;
  }
  .refusal {
    margin: 0;
    color: var(--danger);
    font-size: 14px;
  }
  .phone-only {
    display: none;
  }
  @media (max-width: 40rem) {
    .setup {
      overflow: visible;
      padding: 12px 14px 0;
    }
    .card {
      margin-bottom: var(--space-3);
      gap: 14px;
      padding: 0;
      border: 0;
      background: none;
    }
    h1 {
      font-size: 24px;
    }
    .rs {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas:
        'label'
        'picker'
        'cap'
        'note';
      gap: 6px;
    }
    .wide-only {
      display: none;
    }
    .phone-only {
      display: flex;
    }
    .no-edit {
      grid-area: note;
      align-items: center;
      gap: var(--space-1);
      margin: 0;
      font-size: 13px;
      color: var(--muted);
    }
  }
</style>
