<script lang="ts">
  // PROTOTYPE, throwaway: the batch settings (working space amount and style, front matter), used in the set-up card and the workspace panel.
  // The values are bindable, so the phone sheet and its summary line share one set of settings.
  interface Props {
    onchange?: () => void;
    showFront?: boolean;
    amount?: string;
    style?: 'Blank' | 'Lined' | 'Grid';
    front?: boolean;
  }
  let { onchange, showFront = true, amount = $bindable('½ page'), style = $bindable('Lined'), front = $bindable(false) }: Props = $props();

  const uid = $props.id();
  const amounts = ['¼ page', '½ page', '1 page', 'Own page'];
  const styles = ['Blank', 'Lined', 'Grid'] as const;

  function set(fn: () => void) {
    fn();
    onchange?.();
  }
</script>

<div class="bc">
<div class="batch">
  <div class="f-field">
    <span class="f-label" id="{uid}-amount">Space under each question</span>
    <div class="f-seg amounts" role="radiogroup" aria-labelledby="{uid}-amount">
      {#each amounts as a (a)}
        <button role="radio" aria-checked={amount === a} onclick={() => set(() => (amount = a))}>{a}</button>
      {/each}
    </div>
  </div>
  <div class="f-field">
    <span class="f-label" id="{uid}-style">Style</span>
    <div class="styles" role="radiogroup" aria-labelledby="{uid}-style">
      {#each styles as s (s)}
        <button class="tile" role="radio" aria-checked={style === s} onclick={() => set(() => (style = s))}>
          <span class="swatch {s.toLowerCase()}" aria-hidden="true"></span>
          {s}
        </button>
      {/each}
    </div>
  </div>
  {#if showFront}
    <button class="row" role="switch" aria-checked={front} onclick={() => set(() => (front = !front))}>
      <span class="rtext">
        Keep the cover page
        <span class="f-help">Cover and instructions stay at the start</span>
      </span>
      <span class="f-switch" class:on={front}></span>
    </button>
  {/if}
</div>
</div>

<style>
  .bc {
    container-type: inline-size;
  }
  .batch {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  @container (min-width: 520px) {
    .batch {
      display: grid;
      grid-template-columns: 1.25fr 1fr;
      column-gap: 24px;
    }
    .row {
      grid-column: 1 / -1;
    }
  }
  /* Narrow panels (the workspace's right panel) can't fit four labelled segments in a row with real padding, so they make two rows of two. */
  @container (max-width: 320px) {
    .amounts {
      grid-auto-flow: row;
      grid-template-columns: 1fr 1fr;
    }
  }
  .styles {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  .tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 8px 6px 8px;
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    background: var(--raised);
    color: var(--muted);
    font: 500 13px/1 var(--font-ui);
    cursor: pointer;
    transition:
      border-color var(--fast),
      box-shadow var(--fast),
      color var(--fast);
  }
  .tile:hover {
    border-color: var(--control);
    color: var(--ink);
  }
  .tile[aria-checked='true'] {
    border-color: var(--accent);
    color: var(--ink);
    box-shadow: 0 0 0 1px var(--accent), var(--e1);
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
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 44px;
    margin: -4px -8px;
    padding: 4px 8px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--ink);
    font: 14px/20px var(--font-ui);
    text-align: left;
    cursor: pointer;
  }
  .row:hover {
    background: var(--sunken);
  }
  .rtext {
    display: flex;
    flex-direction: column;
  }
  @media (max-width: 40rem) {
    .tile {
      min-height: 64px;
    }
  }
</style>
