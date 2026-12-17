<script lang="ts">
  import type { WorksheetOptions } from '../../engine';
  import { NO_BATCH_CHANGES, type BatchChanges } from '../../workspace';
  import Icon from '../Icon.svelte';
  import { workingSpaceAmounts, workingSpaceStyles } from '../workingSpaceChoices';

  interface Props {
    options: WorksheetOptions;
    changed?: BatchChanges;
    controls: string;
    onopen: () => void;
    ref?: HTMLButtonElement;
  }

  let { options, changed = NO_BATCH_CHANGES, controls, onopen, ref = $bindable() }: Props = $props();

  const amount = $derived(workingSpaceAmounts.find((a) => a.value === options.workingSpace)?.text ?? options.workingSpace);
  const style = $derived(workingSpaceStyles.find((s) => s.value === options.workingSpaceStyle)?.text ?? options.workingSpaceStyle);
</script>

<button bind:this={ref} type="button" class="summary" aria-expanded="false" aria-controls={controls} onclick={onopen}>
  <span class="tiles">
    <span class="tile"><span class="tl">Working space {#if changed.workingSpace}<span class="changed"><span aria-hidden="true">·</span> changed</span>{/if}</span><span class="tv">{amount}</span></span>
    <span class="tile"
      ><span class="tl">Style</span><span class="tv"><span class="swatch {options.workingSpaceStyle}" aria-hidden="true"></span>{style}</span></span
    >
    <span class="tile"><span class="tl">Cover page {#if changed.keepFrontMatter}<span class="changed"><span aria-hidden="true">·</span> changed</span>{/if}</span><span class="tv">{options.keepFrontMatter ? 'Kept' : 'Removed'}</span></span>
  </span>
  <span class="change"><span class="change-word">Change</span><Icon name="chevron-down" size={18} /></span>
</button>

<style>
  .summary {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 0;
    padding: 12px 0;
    border: 0;
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    font-weight: 400;
    text-align: left;
    white-space: normal;
  }
  .summary:active {
    background: transparent;
    box-shadow: none;
  }
  .summary:active .tile {
    background: var(--sunken);
    box-shadow: var(--inset);
  }
  @media (hover: hover) {
    .summary:hover:not(:disabled) {
      border-color: var(--line);
      background: transparent;
      box-shadow: none;
      transform: none;
    }
    .summary:hover .tile {
      border-color: var(--line-strong);
    }
  }
  .tiles {
    flex: 1 1 auto;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-1);
    max-width: 456px;
    min-width: 0;
  }
  .tile {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    padding: 7px 11px var(--space-1);
    border: 1px solid var(--line);
    border-radius: var(--radius-xs);
    background: color-mix(in srgb, var(--paper) 70%, transparent);
    transition: border-color var(--fast);
  }
  .tl {
    color: var(--muted);
    font: 500 13px/18px var(--font-ui);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .changed {
    color: var(--warn-ink);
    font-weight: 600;
  }
  .tv {
    display: flex;
    align-items: center;
    gap: 7px;
    overflow: hidden;
    color: var(--ink);
    font: 600 15px/22px var(--font-ui);
    white-space: nowrap;
  }
  .swatch {
    flex: none;
    width: 15px;
    height: 18px;
    border-radius: 2px;
    background-color: var(--paper);
    box-shadow: inset 0 0 0 1px var(--line-strong);
  }
  .swatch.lined {
    background-image: var(--swatch-lined);
  }
  .swatch.grid {
    background-image: var(--swatch-grid);
  }
  .change {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: var(--space-half);
    margin-left: auto;
    color: var(--ink-2);
    font: 600 15px/1 var(--font-ui);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 4px;
  }
  @media (max-width: 40rem) {
    .summary {
      gap: 6px;
      padding: 10px 0;
    }
    .tiles {
      gap: 6px;
    }
    .tile {
      padding: 6px var(--space-1) 7px;
    }
    .tl {
      font-size: 12px;
      line-height: 16px;
    }
    .tv {
      gap: 5px;
      font-size: 14px;
      line-height: 20px;
    }
    .change {
      width: 24px;
      justify-content: center;
    }
    .change-word {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }
</style>
