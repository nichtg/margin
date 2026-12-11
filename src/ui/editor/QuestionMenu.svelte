<script lang="ts">
  import { DropdownMenu } from 'bits-ui';
  import Icon from '../Icon.svelte';

  interface Props {
    rebuilding: boolean;
    ondiscard: (discarded: boolean) => void;
  }

  let { rebuilding, ondiscard }: Props = $props();
</script>

<DropdownMenu.Root>
  <DropdownMenu.Trigger class="q-more" aria-label="More question actions">
    <Icon name="more" size={18} />
  </DropdownMenu.Trigger>
  <DropdownMenu.Portal>
    <DropdownMenu.Content class="q-menu" align="end" sideOffset={6}>
      <DropdownMenu.Item class="item" disabled={rebuilding} onSelect={() => ondiscard(true)}>
        <Icon name="x" size={16} />
        <span>Not a question<span class="why">Its content joins the question before it.</span></span>
      </DropdownMenu.Item>
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>

<style>
  :global(.q-more) {
    display: grid;
    place-items: center;
    flex: none;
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
  :global(.q-more[aria-expanded='true']) {
    background: var(--sunken);
  }
  @media (hover: hover) {
    :global(.q-more:hover) {
      background: var(--sunken);
      box-shadow: none;
      transform: none;
    }
  }
  :global(.q-menu) {
    z-index: 80;
    width: 248px;
    padding: 6px;
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--e3);
    box-sizing: border-box;
  }
  :global(.q-menu .item) {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: var(--space-1) 10px;
    border-radius: var(--radius-xs);
    color: var(--ink);
    font: 14px/20px var(--font-ui);
    cursor: pointer;
  }
  :global(.q-menu .item[data-highlighted]) {
    background: var(--sunken);
  }
  :global(.q-menu .item[data-disabled]) {
    color: var(--muted);
    cursor: default;
  }
  :global(.q-menu .item .icon) {
    flex: none;
    margin-top: 2px;
    color: var(--muted);
  }
  .why {
    display: block;
    color: var(--muted);
    font-size: 13px;
    line-height: 18px;
  }
</style>
