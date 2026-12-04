<script lang="ts">
  // PROTOTYPE, throwaway: the rule set chip and its menu: pick a rule set, start or import one, and act on the current one.
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { ms } from './reveal';
  import Icon from './Icon.svelte';

  interface Props {
    open?: boolean;
    kind?: 'bar' | 'big' | 'change';
    onedit?: () => void;
    current?: string;
    // Picking another rule set (Q43): the workspace decides whether to re-run straight away or ask first.
    onpick?: (name: string) => void;
  }
  let { open = $bindable(false), kind = 'bar', onedit, current = 'NUS Past Year (Question N)', onpick }: Props = $props();

  const yours = ['NUS Past Year (Question N)', 'MA1521 tutorials'];
  // Each starter is named the same way: one sample of the label it finds, in quotes.
  const starters = ['Labels like “Question 1”', 'Labels like “Q1”', 'Labels like “1.”'];

  let root: HTMLElement;
  function outside(e: PointerEvent) {
    if (open && !root.contains(e.target as Node)) open = false;
  }
  function key(e: KeyboardEvent) {
    if (open && e.key === 'Escape') open = false;
  }
  function choose(r: string) {
    open = false;
    if (r !== current) onpick?.(r);
  }
  function edit() {
    open = false;
    onedit?.();
  }
</script>

<svelte:window onpointerdown={outside} onkeydown={key} />

<div class="wrap {kind}" bind:this={root}>
  {#if kind === 'change'}
    <button class="btn ghost small change" aria-haspopup="menu" aria-expanded={open} onclick={() => (open = !open)}>
      Change<Icon name="chevron-down" size={16} />
    </button>
  {:else}
    <button class="chip" aria-haspopup="menu" aria-expanded={open} onclick={() => (open = !open)}>
      {#if kind === 'bar'}<span class="label">Rule set</span>{/if}
      <span class="chip-name">{current}</span>
      <Icon name="chevron-down" size={16} />
    </button>
  {/if}

  {#if open}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="sheet-scrim" aria-hidden="true" onclick={() => (open = false)}></div>
    <div class="menu" role="menu" aria-label="Rule sets" transition:fly={{ y: -4, duration: ms(160), easing: cubicOut }}>
      <div class="group">
        <div class="label head">Your rule sets</div>
        {#each yours as r (r)}
          <button role="menuitemradio" aria-checked={r === current} class="item" onclick={() => choose(r)}>
            <span class="tick">{#if r === current}<Icon name="check" size={16} />{/if}</span>{r}
          </button>
        {/each}
        <div class="label head">Starters</div>
        {#each starters as r (r)}
          <button role="menuitemradio" aria-checked={r === current} class="item" onclick={() => choose(r)}>
            <span class="tick">{#if r === current}<Icon name="check" size={16} />{/if}</span>{r}
          </button>
        {/each}
      </div>
      <div class="group split">
        <button role="menuitem" class="item wide-edit"><Icon name="plus" size={16} />New</button>
        <!-- A new rule set opens straight in rule set mode, so phones disable it for the same reason as Edit. -->
        <div class="item phone-edit" role="menuitem" aria-disabled="true">
          <Icon name="plus" size={16} />
          <span>New<span class="why">Needs a larger screen</span></span>
        </div>
        <button role="menuitem" class="item"><Icon name="upload" size={16} />Import</button>
      </div>
      <div class="group">
        <div class="label head">This rule set</div>
        <button role="menuitem" class="item wide-edit" onclick={edit}><Icon name="edit" size={16} />Edit</button>
        <div class="item phone-edit" role="menuitem" aria-disabled="true">
          <Icon name="monitor" size={16} />
          <span>Edit<span class="why">Editing rule sets needs a larger screen</span></span>
        </div>
        <button role="menuitem" class="item"><Icon name="copy" size={16} />Duplicate</button>
        <button role="menuitem" class="item"><Icon name="link" size={16} />Copy share link</button>
        <button role="menuitem" class="item"><Icon name="save" size={16} />Save to file</button>
        <button role="menuitem" class="item danger"><Icon name="trash" size={16} />Delete</button>
      </div>
    </div>
  {/if}
</div>

<style>
  .wrap {
    position: relative;
    min-width: 0;
  }
  .chip {
    display: flex;
    gap: 8px;
    align-items: center;
    max-width: 100%;
    height: 36px;
    padding: 0 12px 0 14px;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    background: var(--raised);
    color: var(--ink);
    font: 14px/1 var(--font-ui);
    cursor: pointer;
    box-shadow: var(--e1);
    transition:
      box-shadow var(--fast),
      border-color var(--fast);
  }
  .chip:hover,
  .chip[aria-expanded='true'] {
    border-color: var(--control);
    box-shadow: var(--e2);
  }
  .chip :global(.icon) {
    color: var(--muted);
    transition: transform var(--base) var(--ease-out);
  }
  .chip[aria-expanded='true'] :global(.icon) {
    transform: rotate(180deg);
  }
  .change {
    gap: 6px;
    padding: 0 10px 0 14px;
  }
  .change[aria-expanded='true'] :global(.icon) {
    transform: rotate(180deg);
  }
  .change :global(.icon) {
    transition: transform var(--base) var(--ease-out);
  }
  .wrap.change .menu {
    left: auto;
    right: 0;
  }
  .big .chip {
    height: 44px;
    padding: 0 14px 0 18px;
    font: 500 16px/1 var(--font-ui);
  }
  .chip-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .menu {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 20;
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
  .group + .group {
    border-top: 1px solid var(--line);
    margin-top: 6px;
    padding-top: 6px;
  }
  .split {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2px;
  }
  .head {
    padding: 8px 10px 4px;
  }
  .item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 36px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--radius-xs);
    background: transparent;
    color: var(--ink);
    font: 14px/20px var(--font-ui);
    text-align: left;
    cursor: pointer;
    box-sizing: border-box;
  }
  .item:hover,
  .item:focus-visible {
    background: var(--sunken);
  }
  .item :global(.icon) {
    color: var(--muted);
  }
  .tick {
    width: 16px;
    flex: none;
  }
  .item[aria-checked='true'] {
    font-weight: 600;
  }
  .item[aria-checked='true'] :global(.icon) {
    color: var(--ink);
  }
  .danger,
  .danger :global(.icon) {
    color: var(--danger);
  }
  .sheet-scrim {
    display: none;
  }
  .phone-edit {
    display: none;
    cursor: default;
  }
  .phone-edit:hover {
    background: transparent;
  }
  .phone-edit > span {
    display: flex;
    flex-direction: column;
    padding: 6px 0;
    color: var(--muted);
  }
  .why {
    font-size: 13px;
    line-height: 18px;
  }

  /* Phone: the menu is a bottom sheet, and Edit says why it isn't available. */
  @media (max-width: 40rem) {
    .chip {
      width: 100%;
      height: 44px;
    }
    .chip-name {
      flex: 1;
      text-align: left;
    }
    .menu,
    .wrap.change .menu {
      position: fixed;
      top: auto;
      left: 8px;
      right: 8px;
      bottom: 8px;
      width: auto;
      max-height: 80vh;
      border-radius: var(--radius-lg);
      padding: 8px;
    }
    .item {
      min-height: 44px;
    }
    .sheet-scrim {
      display: block;
      position: fixed;
      inset: 0;
      z-index: 19;
      background: rgb(35 32 27 / 0.32);
    }
    .wide-edit {
      display: none;
    }
    .phone-edit {
      display: flex;
    }
  }
</style>
