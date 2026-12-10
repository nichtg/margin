<script lang="ts">
  import { RadioGroup, Switch } from 'bits-ui';
  import type { WorkingSpaceAmount, WorkingSpaceStyle, WorksheetOptions } from '../engine';
  import { workingSpaceAmounts, workingSpaceStyles } from './workingSpaceChoices';

  interface Props {
    options: WorksheetOptions;
    onchange: (options: WorksheetOptions) => void;
  }

  let { options, onchange }: Props = $props();

  const uid = $props.id();
</script>

<div class="bc">
  <div class="batch">
    <div class="f-field">
      <span class="f-label" id="{uid}-amount">Space under each question</span>
      <RadioGroup.Root
        class="keys amounts"
        orientation="horizontal"
        aria-labelledby="{uid}-amount"
        value={options.workingSpace}
        onValueChange={(v) => onchange({ ...options, workingSpace: v as WorkingSpaceAmount })}
      >
        {#each workingSpaceAmounts as a (a.value)}
          <RadioGroup.Item class="key" value={a.value}>{a.text}</RadioGroup.Item>
        {/each}
      </RadioGroup.Root>
    </div>
    <div class="f-field">
      <span class="f-label" id="{uid}-style">Style</span>
      <RadioGroup.Root
        class="keys styles"
        orientation="horizontal"
        aria-labelledby="{uid}-style"
        value={options.workingSpaceStyle}
        onValueChange={(v) => onchange({ ...options, workingSpaceStyle: v as WorkingSpaceStyle })}
      >
        {#each workingSpaceStyles as s (s.value)}
          <RadioGroup.Item class="key tile" value={s.value}>
            <span class="swatch {s.value}" aria-hidden="true"></span>
            {s.text}
          </RadioGroup.Item>
        {/each}
      </RadioGroup.Root>
    </div>
    <Switch.Root
      class="row"
      aria-labelledby="{uid}-front"
      aria-describedby="{uid}-front-help"
      checked={options.keepFrontMatter}
      onCheckedChange={(on) => onchange({ ...options, keepFrontMatter: on })}
    >
      <span class="rtext">
        <span id="{uid}-front">Keep the cover page</span>
        <span class="f-help" id="{uid}-front-help">Cover and instructions stay at the start</span>
      </span>
      <span class="f-switch" class:on={options.keepFrontMatter} aria-hidden="true"></span>
    </Switch.Root>
  </div>
</div>

<style>
  .bc {
    container-type: inline-size;
  }
  .batch {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  @container (min-width: 520px) {
    .batch {
      display: grid;
      grid-template-columns: 1.25fr 1fr;
      column-gap: var(--space-3);
    }
    .batch :global(.row) {
      grid-column: 1 / -1;
    }
  }
  .batch :global(.keys) {
    display: grid;
    gap: var(--space-1);
  }
  .batch :global(.amounts) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .batch :global(.styles) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  @container (max-width: 320px) {
    .batch :global(.amounts) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  .batch :global(.key) {
    min-width: 0;
    min-height: 44px;
    height: auto;
    padding: var(--space-1) var(--space-half);
    border-color: var(--line-strong);
    background: var(--raised);
    color: var(--ink-2);
    font: 500 14px/1.1 var(--font-ui);
    white-space: normal;
    box-shadow: 0 2px 0 var(--line-strong);
  }
  .batch :global(.tile) {
    flex-direction: column;
    gap: 6px;
  }
  .batch :global(.key[aria-checked='true']) {
    border-color: var(--accent);
    background: var(--sunken);
    color: var(--ink);
    font-weight: 650;
    box-shadow:
      inset 0 0 0 1px var(--accent),
      var(--inset);
    transform: translateY(2px);
  }
  @media (hover: hover) {
    .batch :global(.key:hover:not(:disabled)) {
      border-color: var(--ink-2);
      background: var(--paper);
      box-shadow: 0 2px 0 var(--line-strong);
      transform: none;
    }
    .batch :global(.key[aria-checked='true']:hover:not(:disabled)) {
      border-color: var(--accent);
      background: var(--sunken);
      box-shadow:
        inset 0 0 0 1px var(--accent),
        var(--inset);
      transform: translateY(2px);
    }
    .batch :global(.row:hover:not(:disabled)) {
      background: var(--sunken);
      box-shadow: none;
      transform: none;
    }
  }
  .swatch {
    width: 100%;
    max-width: 56px;
    height: 28px;
    border-radius: 3px;
    background-color: var(--paper);
    box-shadow: 0 0 0 1px var(--line);
  }
  .swatch.lined {
    background-image: var(--swatch-lined);
  }
  .swatch.grid {
    background-image: var(--swatch-grid);
  }
  .batch :global(.row) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 44px;
    height: auto;
    margin: calc(-1 * var(--space-half)) calc(-1 * var(--space-1));
    padding: var(--space-half) var(--space-1);
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--ink);
    font: 14px/20px var(--font-ui);
    text-align: left;
    box-shadow: none;
    cursor: pointer;
  }
  .rtext {
    display: flex;
    flex-direction: column;
  }
  @media (max-width: 40rem) {
    .batch :global(.tile) {
      min-height: 64px;
    }
  }
</style>
