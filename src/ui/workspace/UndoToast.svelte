<script lang="ts">
  import Icon from '../Icon.svelte';
  import FileName from './FileName.svelte';

  interface Props {
    name: string;
    onundo: () => void;
    ondismiss: () => void;
    onpause: () => void;
    onresume: () => void;
  }

  let { name, onundo, ondismiss, onpause, onresume }: Props = $props();

  const isUndoShortcut = (e: KeyboardEvent) => (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'z';
  const isTyping = (target: EventTarget | null) => target instanceof HTMLElement && !!target.closest('input, textarea, select, [contenteditable]');

  function undoByShortcut(e: KeyboardEvent) {
    if (e.defaultPrevented || !isUndoShortcut(e) || isTyping(e.target)) return;
    e.preventDefault();
    onundo();
  }
</script>

<svelte:window onkeydown={undoByShortcut} />

<div class="toast" role="status" onpointerenter={onpause} onpointerleave={onresume} onfocusin={onpause} onfocusout={onresume}>
  <span class="msg">Removed <span class="name"><FileName {name} /></span>.</span>
  <button type="button" class="undo" aria-keyshortcuts="Control+Z Meta+Z" onclick={onundo}>Undo</button>
  <button type="button" class="x" aria-label="Dismiss" onclick={ondismiss}><Icon name="x" size={16} /></button>
</div>

<style>
  .toast {
    display: flex;
    align-items: center;
    gap: 10px;
    width: max-content;
    max-width: min(30rem, calc(100vw - 16px));
    min-height: 48px;
    padding: var(--space-half) var(--space-half) var(--space-half) 14px;
    background: var(--accent);
    color: var(--accent-ink);
    border-radius: var(--radius-sm);
    box-shadow: var(--e3);
    font: 14px/20px var(--font-ui);
  }
  .msg {
    flex: 1;
    min-width: 0;
    display: flex;
    white-space: nowrap;
  }
  .name {
    min-width: 0;
    margin-left: 0.3em;
    font-weight: 500;
  }
  .undo,
  .x {
    flex: none;
    min-height: 40px;
    border: 0;
    border-radius: var(--radius-xs);
    background: transparent;
    box-shadow: none;
    color: inherit;
    font: 600 14px/1 var(--font-ui);
  }
  .undo {
    padding: 0 12px;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .x {
    width: 40px;
    padding: 0;
    display: grid;
    place-items: center;
  }
  .undo:focus-visible,
  .x:focus-visible {
    outline: 2px solid var(--accent-ink);
    outline-offset: -2px;
  }
  @media (hover: hover) {
    .undo:hover,
    .x:hover {
      background: var(--accent-hover);
      color: var(--accent-ink);
      box-shadow: none;
      transform: none;
    }
  }
  @media (max-width: 40rem) {
    .toast {
      box-sizing: border-box;
      width: 100%;
      max-width: none;
      min-height: 56px;
    }
    .undo,
    .x {
      min-height: 44px;
    }
    .x {
      width: 44px;
    }
  }
</style>
