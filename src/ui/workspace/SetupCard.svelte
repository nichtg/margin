<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { RuleSet, WorksheetOptions } from '../../engine';
  import BatchSettings from '../BatchSettings.svelte';
  import Icon from '../Icon.svelte';
  import PrivacyNote from '../PrivacyNote.svelte';
  import DropZone from './DropZone.svelte';

  interface Props {
    ruleSet: RuleSet;
    // The rule set chip, whose menu changes the rule set.
    chip?: Snippet;
    options: WorksheetOptions;
    onoptions: (options: WorksheetOptions) => void;
    // A plain message refusing the last files dropped, or null.
    refusal: string | null;
    onfiles: (files: File[]) => void;
  }

  let { ruleSet, chip, options, onoptions, refusal, onfiles }: Props = $props();
</script>

<main class="setup">
  <h1>Make worksheets</h1>
  <ol class="card">
    <li class="step">
      <span class="num" aria-hidden="true">1</span>
      <div class="sbody">
        <h2 class="shead">Rule set</h2>
        {#if chip}
          {@render chip()}
        {:else}
          <p class="rs-name">{ruleSet.name}</p>
        {/if}
        {#if ruleSet.description}
          <p class="rs-sum">{ruleSet.description}</p>
        {/if}
        <p class="no-edit phone-only"><Icon name="monitor" size={16} />Editing rule sets needs a larger screen</p>
      </div>
    </li>
    <li class="step">
      <span class="num" aria-hidden="true">2</span>
      <div class="sbody">
        <h2 class="shead">Working space</h2>
        <BatchSettings {options} onchange={onoptions} />
      </div>
    </li>
    <li class="step">
      <span class="num" aria-hidden="true">3</span>
      <div class="sbody">
        <h2 class="shead"><span class="wide-only">Drop PDFs</span><span class="phone-only">Add PDFs</span></h2>
        <DropZone {onfiles} />
        {#if refusal}
          <p class="refusal" role="alert">{refusal}</p>
        {/if}
        <div class="quiet"><PrivacyNote /></div>
      </div>
    </li>
  </ol>
</main>

<style>
  .setup {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: var(--space-3) var(--space-3) var(--space-6);
  }
  h1 {
    margin: 0 0 var(--space-2);
    text-align: center;
    font: 500 36px/1.15 var(--font-display);
    letter-spacing: -0.01em;
  }
  .card {
    list-style: none;
    margin: 0 auto;
    padding: 0;
    width: min(42rem, 100%);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    box-shadow: var(--e3);
  }
  .step {
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr);
    gap: var(--space-2);
    padding: 20px 28px;
  }
  .step + .step {
    border-top: 1px solid var(--line);
  }
  .num {
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--sunken);
    font: 600 14px/1 var(--font-ui);
    box-shadow: inset 0 0 0 1px var(--line);
  }
  .sbody {
    min-width: 0;
  }
  .shead {
    min-height: 28px;
    margin: 0 0 12px;
    font: 600 15px/28px var(--font-ui);
  }
  .rs-name {
    margin: 0 0 var(--space-half);
    font: 500 18px/1.3 var(--font-display);
  }
  .rs-sum {
    margin: var(--space-1) 0 0;
    color: var(--muted);
    font-size: 14px;
  }
  .refusal {
    margin: 12px 0 0;
    color: var(--danger);
    font-size: 14px;
  }
  .quiet {
    margin-top: 12px;
  }
  .phone-only {
    display: none;
  }
  @media (max-width: 40rem) {
    .wide-only {
      display: none;
    }
    .phone-only {
      display: inline;
    }
    .no-edit {
      display: flex;
      align-items: center;
      gap: var(--space-1);
      margin: var(--space-1) 0 0;
      font-size: 13px;
      color: var(--muted);
    }
    .setup {
      padding: var(--space-2) var(--space-1) var(--space-4);
    }
    h1 {
      font-size: 28px;
    }
    .step {
      grid-template-columns: minmax(0, 1fr);
      padding: var(--space-2);
    }
    .num {
      display: none;
    }
  }
</style>
