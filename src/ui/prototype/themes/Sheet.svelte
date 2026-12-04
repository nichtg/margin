<script lang="ts">
  // PROTOTYPE, throwaway: a phone bottom sheet with a drag handle, a title and Done. Escape, the scrim, Done or a drag down close it.
  import type { Snippet } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { ms } from './reveal';
  import { trap } from './trap';

  interface Props {
    title: string;
    onclose: () => void;
    children: Snippet;
  }
  let { title, onclose, children }: Props = $props();
  const uid = $props.id();

  // Dragging the handle down moves the sheet with the finger; past a third of its height, letting go closes it.
  let sheet: HTMLElement;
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
    if (dy > sheet.offsetHeight / 3) onclose();
    else dy = 0;
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="scrim" onclick={onclose} transition:fade={{ duration: ms(200) }}></div>
<div
  class="sheet"
  class:dragging
  role="dialog"
  aria-modal="true"
  aria-labelledby="{uid}-title"
  tabindex="-1"
  data-autofocus="true"
  bind:this={sheet}
  use:trap={onclose}
  style:transform={dy ? `translateY(${dy}px)` : undefined}
  transition:fly={{ y: 480, duration: ms(280), easing: cubicOut, opacity: 1 }}
>
  <!-- The handle drags the sheet; Done, Escape and the scrim do the same without dragging (WCAG 2.5.7). -->
  <div class="handle" aria-hidden="true" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
    <span></span>
  </div>
  <header class="head">
    <h2 id="{uid}-title">{title}</h2>
    <button class="btn small done" onclick={onclose}>Done</button>
  </header>
  <div class="body">{@render children()}</div>
</div>

<style>
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 60;
    background: rgb(35 32 27 / 0.32);
  }
  .sheet {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 61;
    max-height: 88dvh;
    display: flex;
    flex-direction: column;
    background: var(--surface);
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    box-shadow: var(--e3), 0 -12px 40px -16px rgb(60 45 20 / 0.35);
    transition: transform var(--base) var(--ease-out);
  }
  /* The sheet itself takes focus on open, so a screen reader starts at its title; Tab then reaches Done and the settings. */
  .sheet:focus {
    outline: none;
  }
  .sheet.dragging {
    transition: none;
  }
  .handle {
    display: grid;
    place-items: center;
    height: 36px;
    touch-action: none;
    cursor: grab;
  }
  .handle span {
    width: 40px;
    height: 5px;
    border-radius: 999px;
    background: var(--line-strong);
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 0 16px 12px 20px;
    border-bottom: 1px solid var(--line);
  }
  .head h2 {
    margin: 0;
    font: 500 22px/1.2 var(--font-display);
  }
  .done {
    min-width: 88px;
    height: 44px;
  }
  .body {
    overflow: auto;
    padding: 16px 20px calc(24px + env(safe-area-inset-bottom));
  }
  @media (prefers-reduced-motion: reduce) {
    .sheet {
      transition: none;
    }
  }
</style>
