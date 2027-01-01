<script lang="ts" module>
  export interface Choice {
    key: string;
    example: string;
    ticked: boolean;
    locked?: boolean;
    toggle: () => void;
    remove?: () => void;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from '../../Icon.svelte';

  interface Props {
    labelledby: string;
    choices: Choice[];
    disabled?: boolean;
    lockedReasonId?: string;
    lastRow?: Snippet;
  }

  let { labelledby, choices, disabled = false, lockedReasonId, lastRow }: Props = $props();
</script>

<div class="choices" class:off={disabled} role="group" aria-labelledby={labelledby}>
  {#each choices as choice (choice.key)}
    {@const locked = !disabled && choice.locked}
    <div class="row">
      <label class:locked>
        <input
          type="checkbox"
          checked={choice.ticked}
          disabled={disabled || choice.locked}
          aria-describedby={locked ? lockedReasonId : undefined}
          onchange={choice.toggle}
        />
        <span>{choice.example}</span>
      </label>
      {#if choice.remove}
        <button type="button" class="row-button remove" aria-label="Remove {choice.example}" disabled={disabled || choice.locked} onclick={choice.remove}>
          <Icon name="x" size={14} />
        </button>
      {/if}
    </div>
  {/each}
  {#if lastRow}
    <div class="row">{@render lastRow()}</div>
  {/if}
</div>

<style>
  .choices {
    --row-height: 34px;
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
    min-height: var(--row-height);
  }
  .row + .row {
    border-top: 1px solid var(--line);
  }
  label {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    min-height: var(--row-height);
    padding: 0 12px;
    font: 14px/20px var(--font-ui);
    cursor: pointer;
  }
  label span {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  input {
    flex: none;
  }
  .off label,
  label.locked,
  input:disabled {
    cursor: not-allowed;
  }
  .row:has(input[type='checkbox']:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  input:focus-visible {
    outline-color: transparent;
  }
  .row :global(.row-button) {
    align-self: stretch;
    height: auto;
    min-height: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--muted);
    box-shadow: none;
    transform: none;
  }
  .row :global(.row-button:focus-visible) {
    outline-offset: -2px;
  }
  .row .remove {
    flex: none;
    width: 40px;
    padding: 0;
  }
  @media (hover: hover) {
    .choices:not(.off) label:not(.locked):hover,
    .row :global(.row-button:hover:not(:disabled)) {
      background: color-mix(in srgb, var(--sunken) 55%, transparent);
      color: var(--ink);
    }
  }
  .row :global(.row-button:active:not(:disabled)) {
    background: var(--sunken);
    box-shadow: var(--inset);
  }
  @media (max-width: 40rem) {
    .choices {
      --row-height: 44px;
    }
    .row .remove {
      width: 44px;
    }
  }
</style>
