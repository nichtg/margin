<script lang="ts" module>
  export interface Choice {
    key: string;
    text: string;
    on: boolean;
    toggle: () => void;
    custom?: boolean;
  }
</script>

<script lang="ts">
  // PROTOTYPE, throwaway: label choices as a checkbox list, or the same list inside a dropdown.
  import { Popover } from 'bits-ui';
  import { tick } from 'svelte';
  import Icon from '../Icon.svelte';

  interface Props {
    mode: string;
    labelledby: string;
    choices: Choice[];
    disabled?: boolean;
    onadd?: (symbol: string) => void;
    describe?: (symbol: string) => string;
  }
  let { mode, labelledby, choices, disabled = false, onadd, describe }: Props = $props();

  // A custom symbol that is unticked stays listed until it is removed with the cross.
  let kept = $state<string[]>([]);
  const rows = $derived<Choice[]>([
    ...choices,
    ...kept
      .filter((k) => !choices.some((c) => c.key === k))
      .map((k) => ({ key: k, text: describe?.(k) ?? k, on: false, custom: true, toggle: () => onadd?.(k) })),
  ]);
  const on = $derived(rows.filter((r) => r.on));
  const summary = $derived(on.length ? on.slice(0, 2).map((r) => r.text).join(', ') + (on.length > 2 ? `, +${on.length - 2}` : '') : 'None chosen');

  let adding = $state(false);
  let text = $state('');
  let list = $state<HTMLElement>();
  let addButton = $state<HTMLButtonElement>();

  async function change(e: Event, row: Choice) {
    const box = e.currentTarget as HTMLInputElement;
    if (row.custom && !kept.includes(row.key)) kept.push(row.key);
    row.toggle();
    await tick();
    if (box.isConnected) box.checked = rows.find((r) => r.key === row.key)?.on ?? false;
  }
  function remove(row: Choice) {
    if (row.on) row.toggle();
    kept = kept.filter((k) => k !== row.key);
  }
  async function finish(add: boolean) {
    const symbol = text.trim();
    if (add && symbol && !/\s/.test(symbol) && !choices.some((c) => c.key === symbol)) onadd?.(symbol);
    adding = false;
    text = '';
    await tick();
    addButton?.focus();
  }
  function keys(e: KeyboardEvent) {
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    void finish(e.key === 'Enter');
  }
  function arrows(e: KeyboardEvent) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step || !(e.target instanceof HTMLInputElement) || e.target.type !== 'checkbox') return;
    e.preventDefault();
    const boxes = [...(list?.querySelectorAll<HTMLInputElement>('input[type=checkbox]') ?? [])];
    boxes[(boxes.indexOf(e.target) + step + boxes.length) % boxes.length]?.focus();
  }
  const focusOnMount = (node: HTMLElement) => node.focus();
</script>

{#snippet checks()}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div class="choices" class:off={disabled} role="group" aria-labelledby={labelledby} bind:this={list} onkeydown={arrows}>
    {#each rows as row (row.key)}
      <div class="row">
        <label>
          <input type="checkbox" checked={row.on} {disabled} onchange={(e) => change(e, row)} />
          <span>{row.text}</span>
        </label>
        {#if row.custom}
          <button type="button" class="x" aria-label="Remove {row.text}" {disabled} onclick={() => remove(row)}><Icon name="x" size={14} /></button>
        {/if}
      </div>
    {/each}
    {#if onadd}
      <div class="row add">
        {#if adding}
          <input class="f-input" aria-label="Symbol after the number" maxlength="3" placeholder="e.g. *" bind:value={text} onkeydown={keys} {@attach focusOnMount} />
          <button type="button" class="ok" onclick={() => finish(true)}>Add</button>
        {:else}
          <button type="button" class="other" bind:this={addButton} {disabled} onclick={() => (adding = true)}><Icon name="plus" size={16} />Other</button>
        {/if}
      </div>
    {/if}
  </div>
{/snippet}

{#if mode === 'dropdown'}
  <Popover.Root>
    <Popover.Trigger {disabled}>
      {#snippet child({ props })}
        <button {...props} type="button" class="field" aria-label={undefined} aria-labelledby="{labelledby} {labelledby}-sum">
          <span id="{labelledby}-sum">{summary}</span><Icon name="chevron-down" size={16} />
        </button>
      {/snippet}
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Content class="proto-choices-pop" sideOffset={4} align="start">
        {@render checks()}
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>
{:else}
  {@render checks()}
{/if}

<style>
  .choices {
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-sm);
    background: var(--paper);
    overflow: hidden;
  }
  .choices.off {
    background: var(--sunken);
    color: var(--muted);
  }
  .row {
    display: flex;
    align-items: center;
  }
  .row + .row {
    border-top: 1px solid var(--line);
  }
  label {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 34px;
    padding: 0 12px;
    font: 14px/20px var(--font-ui);
    cursor: pointer;
  }
  .off label {
    cursor: not-allowed;
  }
  .choices button.x,
  .choices button.other {
    min-height: 34px;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    transform: none;
    color: var(--muted);
  }
  .choices button.x {
    width: 40px;
    padding: 0;
  }
  .choices button.other {
    flex: 1;
    justify-content: flex-start;
    gap: 11px;
    padding: 0 13px;
  }
  .add {
    gap: 6px;
  }
  .add:has(.ok) {
    padding: 6px;
  }
  .add .f-input {
    flex: 1;
    min-width: 0;
    font-family: var(--font-mono);
  }
  .choices :is(label, button):focus-visible,
  .row:has(input[type='checkbox']:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  .row input[type='checkbox']:focus-visible {
    outline: none;
    box-shadow: none;
  }
  @media (hover: hover) {
    .choices:not(.off) label:hover,
    .choices button:is(.x, .other):hover:not(:disabled) {
      background: color-mix(in srgb, var(--sunken) 55%, transparent);
      color: var(--ink);
    }
  }
  .field,
  .field:hover:not(:disabled) {
    justify-content: space-between;
    width: 100%;
    height: 36px;
    padding: 0 12px;
    border: 1px solid var(--line-strong);
    background: var(--paper);
    font-weight: 400;
    box-shadow: inset 0 1px 2px var(--shadow-tint);
    transform: none;
  }
  .field:hover:not(:disabled) {
    border-color: var(--control);
  }
  .field span {
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.4;
  }
  .field :global(.icon) {
    flex: none;
    color: var(--muted);
  }
  :global(.proto-choices-pop) {
    z-index: 60;
    width: var(--bits-popover-anchor-width);
    max-height: var(--bits-popover-content-available-height);
    overflow: auto;
    border-radius: var(--radius-sm);
    box-shadow: var(--e3);
  }
  @media (max-width: 40rem) {
    label,
    .choices button.x,
    .choices button.other,
    .field,
    .field:hover:not(:disabled) {
      min-height: 44px;
    }
  }
</style>
