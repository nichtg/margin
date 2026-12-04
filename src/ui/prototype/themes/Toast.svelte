<script lang="ts">
  // PROTOTYPE, throwaway: "Removed <name>." with Undo. It leaves after about six seconds; hovering or focusing it pauses the clock.
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { onMount } from 'svelte';
  import { ms } from './reveal';
  import Icon from './Icon.svelte';
  import FileName from './FileName.svelte';

  interface Props {
    name: string;
    onundo: () => void;
    ondismiss: () => void;
    // Screenshots hold the toast in place.
    hold?: boolean;
  }
  let { name, onundo, ondismiss, hold = false }: Props = $props();

  const LIFE = 6000;
  let left = LIFE;
  let since = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function run() {
    if (hold) return;
    since = Date.now();
    timer = setTimeout(ondismiss, left);
  }
  function pause() {
    if (!timer) return;
    clearTimeout(timer);
    timer = undefined;
    left -= Date.now() - since;
  }
  onMount(() => {
    run();
    return () => clearTimeout(timer);
  });
</script>

<!-- A polite status, not an alert: the removal is what the student just asked for. -->
<div
  class="toast"
  role="status"
  onpointerenter={pause}
  onpointerleave={run}
  onfocusin={pause}
  onfocusout={run}
  transition:fly={{ y: 12, duration: ms(220), easing: cubicOut }}
>
  <span class="ok"><Icon name="check" size={16} /></span>
  <span class="msg">Removed <span class="nm"><FileName {name} /></span>.</span>
  <button class="undo" onclick={onundo}>Undo</button>
  <button class="x" aria-label="Dismiss" onclick={ondismiss}><Icon name="x" size={16} /></button>
</div>

<style>
  .toast {
    display: flex;
    align-items: center;
    gap: 10px;
    width: max-content;
    max-width: min(30rem, calc(100vw - 16px));
    min-height: 48px;
    padding: 4px 4px 4px 14px;
    box-sizing: border-box;
    background: var(--accent);
    color: var(--accent-ink);
    border-radius: var(--radius-sm);
    box-shadow: var(--e3);
    font: 14px/20px var(--font-ui);
  }
  .ok {
    display: grid;
    flex: none;
    opacity: 0.8;
  }
  .msg {
    flex: 1;
    min-width: 0;
    display: flex;
    white-space: nowrap;
  }
  .nm {
    min-width: 0;
    margin-left: 0.3em;
    font-weight: 500;
  }
  .undo,
  .x {
    flex: none;
    height: 40px;
    border: 0;
    border-radius: var(--radius-xs);
    background: transparent;
    color: inherit;
    font: 600 14px/1 var(--font-ui);
    cursor: pointer;
  }
  .undo {
    padding: 0 12px;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: color-mix(in srgb, currentColor 45%, transparent);
  }
  .x {
    width: 40px;
    display: grid;
    place-items: center;
    opacity: 0.75;
  }
  .undo:hover,
  .x:hover {
    background: rgb(255 255 255 / 0.12);
    opacity: 1;
  }
  .undo:focus-visible,
  .x:focus-visible {
    outline: 2px solid var(--accent-ink);
    outline-offset: -2px;
  }
  @media (max-width: 40rem) {
    .toast {
      width: 100%;
      max-width: none;
      min-height: 56px;
    }
    .undo,
    .x {
      height: 44px;
    }
    .x {
      width: 44px;
    }
  }
</style>
