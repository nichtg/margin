<script lang="ts">
  import { RadioGroup } from 'bits-ui';
  import type { WorkingSpaceStyle, WorksheetOptions } from '../engine';
  import CoverPageSwitch from './CoverPageSwitch.svelte';
  import { workingSpaceStyles } from './workingSpaceChoices';
  import WorkingSpaceKeys from './WorkingSpaceKeys.svelte';

  interface Props {
    options: WorksheetOptions;
    onchange: (options: WorksheetOptions) => void;
  }

  let { options, onchange }: Props = $props();

  const uid = $props.id();
</script>

<div class="bc">
  <div class="batch">
    <WorkingSpaceKeys value={options.workingSpace} onchange={(workingSpace) => onchange({ ...options, workingSpace })} />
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
    <CoverPageSwitch checked={options.keepFrontMatter} onchange={(keepFrontMatter) => onchange({ ...options, keepFrontMatter })} />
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
    .batch :global(.cover) {
      grid-column: 1 / -1;
    }
  }
  .batch :global(.styles) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .batch :global(.tile) {
    flex-direction: column;
    gap: 6px;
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
  @media (max-width: 40rem) {
    .batch :global(.tile) {
      min-height: 64px;
    }
  }
</style>
