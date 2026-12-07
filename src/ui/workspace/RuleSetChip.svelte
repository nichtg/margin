<script lang="ts">
  import { DropdownMenu } from 'bits-ui';
  import { MediaQuery } from 'svelte/reactivity';
  import type { RuleSetMenu } from '../../workspace';
  import Icon from '../Icon.svelte';

  interface Props {
    menu: RuleSetMenu;
    // The rule set the batch uses, which may already be deleted from the menu.
    name: string;
    // `bar` sits in the top bar with a "Rule set" label; `big` heads the set-up card.
    kind?: 'bar' | 'big';
    open?: boolean;
  }

  let { menu, name, kind = 'bar', open = $bindable(false) }: Props = $props();

  const current = $derived($menu.current);
  const mine = $derived(!!current && !current.readOnly);
  // Phones can pick, import and share rule sets, but making or editing one needs a larger screen.
  const phone = new MediaQuery('max-width: 40rem');
</script>

<DropdownMenu.Root bind:open>
  <DropdownMenu.Trigger class="chip {kind}">
    {#if kind === 'bar'}<span class="label">Rule set</span>{:else}<span class="sr-only">Rule set:</span>{/if}
    <span class="chip-name">{name}</span>
    <Icon name="chevron-down" size={16} />
  </DropdownMenu.Trigger>
  <DropdownMenu.Portal>
    <DropdownMenu.Content class="rs-menu" align="start" sideOffset={6} aria-label="Rule sets">
      <DropdownMenu.RadioGroup value={current?.id ?? ''} onValueChange={(id) => menu.choose(id)}>
        {#if $menu.own.length}
          <DropdownMenu.GroupHeading class="label head">Your rule sets</DropdownMenu.GroupHeading>
          {#each $menu.own as entry (entry.id)}
            {@render choice(entry.id, entry.ruleSet.name)}
          {/each}
        {/if}
        <DropdownMenu.GroupHeading class="label head">Starters</DropdownMenu.GroupHeading>
        {#each $menu.starters as entry (entry.id)}
          {@render choice(entry.id, entry.ruleSet.name)}
        {/each}
      </DropdownMenu.RadioGroup>
      <DropdownMenu.Separator class="sep" />
      <DropdownMenu.Item class="item" disabled={phone.current} onSelect={() => menu.create()}>
        <Icon name="plus" size={16} /><span>New{#if phone.current}<span class="why">Needs a larger screen</span>{/if}</span>
      </DropdownMenu.Item>
      <DropdownMenu.Item class="item" onSelect={() => menu.openImport()}><Icon name="upload" size={16} />Import</DropdownMenu.Item>
      <DropdownMenu.Separator class="sep" />
      <DropdownMenu.Group aria-label="This rule set">
        <DropdownMenu.GroupHeading class="label head">This rule set</DropdownMenu.GroupHeading>
        <DropdownMenu.Item class="item" disabled={!mine || phone.current} onSelect={() => menu.edit()}>
          <Icon name="edit" size={16} /><span
            >Edit{#if phone.current}<span class="why">Needs a larger screen</span>{:else if current?.readOnly}<span class="why"
                >Starters can’t be changed. Duplicate one.</span
              >{/if}</span
          >
        </DropdownMenu.Item>
        <DropdownMenu.Item class="item" disabled={!current} onSelect={() => menu.duplicate()}><Icon name="copy" size={16} />Duplicate</DropdownMenu.Item>
        <DropdownMenu.Item class="item" disabled={!current} onSelect={() => menu.copyShareLink()}><Icon name="link" size={16} />Copy share link</DropdownMenu.Item>
        <DropdownMenu.Item class="item" disabled={!current} onSelect={() => menu.saveToFile()}><Icon name="save" size={16} />Save to file</DropdownMenu.Item>
        <DropdownMenu.Item class="item danger" disabled={!mine} onSelect={() => menu.askDelete()}><Icon name="trash" size={16} />Delete</DropdownMenu.Item>
      </DropdownMenu.Group>
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>

{#snippet choice(id: string, label: string)}
  <DropdownMenu.RadioItem class="item" value={id}>
    {#snippet children({ checked })}
      <span class="tick">{#if checked}<Icon name="check" size={16} />{/if}</span>{label}
    {/snippet}
  </DropdownMenu.RadioItem>
{/snippet}

<style>
  :global(.chip) {
    display: flex;
    gap: var(--space-1);
    align-items: center;
    min-width: 0;
    max-width: 100%;
    height: 36px;
    padding: 0 12px 0 14px;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    background: var(--raised);
    color: var(--ink);
    font: 14px/1 var(--font-ui);
    box-shadow: var(--e1);
    transition:
      box-shadow var(--fast),
      border-color var(--fast);
  }
  :global(.chip[aria-expanded='true']) {
    border-color: var(--control);
    box-shadow: var(--e2);
  }
  @media (hover: hover) {
    :global(.chip:hover) {
      border-color: var(--control);
      box-shadow: var(--e2);
    }
  }
  :global(.chip .icon) {
    flex: none;
    color: var(--muted);
    transition: transform var(--base) var(--ease-out);
  }
  :global(.chip[aria-expanded='true'] .icon) {
    transform: rotate(180deg);
  }
  :global(.chip.big) {
    height: 44px;
    padding: 0 14px 0 18px;
    font: 500 16px/1 var(--font-ui);
  }
  .chip-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* Phones give the chip a row of its own, and keep its label for screen readers only, so the name shows whole. */
  @media (max-width: 40rem) {
    :global(.chip.bar) {
      height: 44px;
    }
    :global(.chip.bar .label) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    :global(.rs-menu .item) {
      min-height: 44px;
    }
  }
  :global(.rs-menu) {
    z-index: 60;
    width: 288px;
    max-height: min(70vh, 560px);
    overflow: auto;
    padding: 6px;
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--e3);
    box-sizing: border-box;
  }
  :global(.rs-menu .head) {
    display: block;
    padding: var(--space-1) 10px var(--space-half);
  }
  :global(.rs-menu .sep) {
    height: 1px;
    margin: 6px 0;
    background: var(--line);
  }
  :global(.rs-menu .item) {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 36px;
    padding: 0 10px;
    border-radius: var(--radius-xs);
    color: var(--ink);
    font: 14px/20px var(--font-ui);
    cursor: pointer;
  }
  :global(.rs-menu .item[data-highlighted]) {
    background: var(--sunken);
  }
  :global(.rs-menu .item[data-disabled]) {
    color: var(--muted);
    cursor: default;
  }
  :global(.rs-menu .item .icon) {
    flex: none;
    color: var(--muted);
  }
  :global(.rs-menu .item[data-state='checked']) {
    font-weight: 600;
  }
  :global(.rs-menu .item[data-state='checked'] .icon) {
    color: var(--ink);
  }
  :global(.rs-menu .item.danger:not([data-disabled])),
  :global(.rs-menu .item.danger:not([data-disabled]) .icon) {
    color: var(--danger);
  }
  .tick {
    width: 16px;
    flex: none;
  }
  .why {
    display: block;
    padding-bottom: 6px;
    color: var(--muted);
    font-size: 13px;
    line-height: 18px;
  }
</style>
