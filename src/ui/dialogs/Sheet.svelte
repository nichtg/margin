<script lang="ts">
  import { Dialog } from 'bits-ui';
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    open?: boolean;
    // The button that opens the sheet; focus goes back to it when the sheet closes.
    trigger: Snippet<[Record<string, unknown>]>;
    children: Snippet;
  }

  let { title, open = $bindable(false), trigger, children }: Props = $props();

  // Dragging the handle down moves the sheet with the finger; past a third of its height, letting go closes it.
  let sheet = $state<HTMLElement | null>(null);
  let startY = 0;
  let dy = $state(0);
  let dragging = $state(false);

  function down(e: PointerEvent) {
    dragging = true;
    startY = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (dragging) dy = Math.max(0, e.clientY - startY);
  }
  function up() {
    if (!dragging) return;
    dragging = false;
    if (sheet && dy > sheet.offsetHeight / 3) open = false;
    dy = 0;
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Trigger>
    {#snippet child({ props })}{@render trigger(props)}{/snippet}
  </Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Overlay class="scrim sheet-scrim" />
    <Dialog.Content class="sheet" bind:ref={sheet} style={dy ? `transform: translateY(${dy}px)` : undefined} data-dragging={dragging || undefined}>
      <!-- The handle drags the sheet; Done, Escape and the scrim close it without dragging. -->
      <div class="sheet-handle" aria-hidden="true" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
        <span></span>
      </div>
      <header class="sheet-head">
        <Dialog.Title class="sheet-title">{title}</Dialog.Title>
        <Dialog.Close class="btn small sheet-done">Done</Dialog.Close>
      </header>
      <div class="sheet-body">{@render children()}</div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>

<style>
  :global(.sheet) {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 71;
    max-height: 88dvh;
    display: flex;
    flex-direction: column;
    background: var(--surface);
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    box-shadow: var(--e3);
    transition: transform var(--base) var(--ease-out);
    animation: sheet-in var(--slow) var(--ease-out);
  }
  :global(.sheet[data-dragging]) {
    transition: none;
  }
  :global(.sheet-scrim) {
    animation: scrim-in var(--slow) var(--ease-out);
  }
  @keyframes -global-sheet-in {
    from {
      transform: translateY(100%);
    }
  }
  @keyframes -global-scrim-in {
    from {
      opacity: 0;
    }
  }
  .sheet-handle {
    display: grid;
    place-items: center;
    height: 36px;
    flex: none;
    touch-action: none;
    cursor: grab;
  }
  .sheet-handle span {
    width: 40px;
    height: 5px;
    border-radius: 999px;
    background: var(--line-strong);
  }
  .sheet-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: 0 var(--space-2) 12px 20px;
    border-bottom: 1px solid var(--line);
    flex: none;
  }
  :global(.sheet-title) {
    margin: 0;
    font: 500 22px/1.2 var(--font-display);
  }
  :global(.sheet-done) {
    min-width: 88px;
    height: 44px;
  }
  .sheet-body {
    overflow: auto;
    padding: var(--space-2) 20px calc(var(--space-3) + env(safe-area-inset-bottom));
  }
</style>
