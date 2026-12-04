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
        class="f-seg amounts"
        orientation="horizontal"
        aria-labelledby="{uid}-amount"
        value={options.workingSpace}
        onValueChange={(v) => onchange({ ...options, workingSpace: v as WorkingSpaceAmount })}
      >
        {#each workingSpaceAmounts as a (a.value)}
          <RadioGroup.Item value={a.value}>{a.text}</RadioGroup.Item>
        {/each}
      </RadioGroup.Root>
    </div>
    <div class="f-field">
      <span class="f-label" id="{uid}-style">Style</span>
      <RadioGroup.Root
        class="styles"
        orientation="horizontal"
        aria-labelledby="{uid}-style"
        value={options.workingSpaceStyle}
        onValueChange={(v) => onchange({ ...options, workingSpaceStyle: v as WorkingSpaceStyle })}
      >
        {#each workingSpaceStyles as s (s.value)}
          <RadioGroup.Item class="tile" value={s.value}>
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
  /* A narrow panel can't fit four labelled segments in a row, so they make two rows of two. */
  @container (max-width: 320px) {
    .batch :global(.amounts) {
      grid-auto-flow: row;
      grid-template-columns: 1fr 1fr;
    }
  }
  .batch :global(.styles) {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-1);
  }
  .batch :global(.tile) {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    height: auto;
    padding: var(--space-1) 6px;
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    background: var(--raised);
    color: var(--muted);
    font: 500 13px/1 var(--font-ui);
    box-shadow: none;
    cursor: pointer;
    transition:
      border-color var(--fast),
      box-shadow var(--fast),
      color var(--fast);
  }
  @media (hover: hover) {
    .batch :global(.tile:hover:not(:disabled)) {
      border-color: var(--control);
      background: var(--raised);
      color: var(--ink);
      box-shadow: none;
      transform: none;
    }
    .batch :global(.tile[aria-checked='true']:hover:not(:disabled)) {
      border-color: var(--accent);
      box-shadow:
        0 0 0 1px var(--accent),
        var(--e1);
    }
    .batch :global(.row:hover:not(:disabled)) {
      background: var(--sunken);
      box-shadow: none;
      transform: none;
    }
  }
  .batch :global(.tile[aria-checked='true']) {
    border-color: var(--accent);
    color: var(--ink);
    box-shadow:
      0 0 0 1px var(--accent),
      var(--e1);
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
    background-image: repeating-linear-gradient(to bottom, transparent 0 6px, var(--line-strong) 6px 7px);
  }
  .swatch.grid {
    background-image:
      repeating-linear-gradient(to bottom, transparent 0 6px, var(--line) 6px 7px),
      repeating-linear-gradient(to right, transparent 0 6px, var(--line) 6px 7px);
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
