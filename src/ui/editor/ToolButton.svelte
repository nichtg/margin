<script lang="ts">
  import { Toolbar, Tooltip } from 'bits-ui';
  import type { Snippet } from 'svelte';

  interface Props {
    // The button's name, also shown in its tooltip.
    label: string;
    // The shortcut key, shown in the tooltip and announced.
    keys?: string;
    pressed?: boolean;
    disabled?: boolean;
    onclick: () => void;
    children: Snippet;
  }

  let { label, keys, pressed, disabled = false, onclick, children }: Props = $props();
</script>

<Tooltip.Root>
  <Tooltip.Trigger {disabled}>
    {#snippet child({ props: trigger })}
      <Toolbar.Button {...trigger} {disabled}>
        {#snippet child({ props })}
          <button {...props} class="tool" class:on={pressed} aria-label={label} aria-keyshortcuts={keys} aria-pressed={pressed} {onclick}>
            {@render children()}
          </button>
        {/snippet}
      </Toolbar.Button>
    {/snippet}
  </Tooltip.Trigger>
  <Tooltip.Portal>
    <Tooltip.Content class="tip" sideOffset={8}>
      {label}
      {#if keys}<kbd>{keys}</kbd>{/if}
    </Tooltip.Content>
  </Tooltip.Portal>
</Tooltip.Root>

<style>
  .tool {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    min-height: 0;
    padding: 0;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    box-shadow: none;
    color: var(--ink);
  }
  @media (hover: hover) {
    .tool:hover:not(:disabled, .on) {
      background: var(--sunken);
      box-shadow: none;
      transform: none;
    }
  }
  .tool.on {
    background: var(--accent);
    color: var(--accent-ink);
    box-shadow: var(--e1);
  }
  @media (hover: hover) {
    .tool.on:hover {
      background: var(--accent);
      transform: none;
    }
  }
  .tool:disabled {
    background: transparent;
    box-shadow: none;
  }
</style>
