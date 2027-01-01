<script lang="ts">
  import { Portal } from 'bits-ui';
  import type { LabelExample } from './labelExamples';

  let { example, name }: { example: LabelExample; name: string } = $props();

  const GAP_PX = 10;
  const EDGE_PX = 8;

  const id = $props.id();
  const title = $derived(`Example: ${name}`);
  let open = $state(false);
  let pinned = $state(false);
  let trigger = $state<HTMLButtonElement>();
  let popup = $state<HTMLElement>();
  let left = $state(0);
  let top = $state(0);
  let maxHeight = $state<number>();

  function show(pin: boolean) {
    pinned = pin;
    open = true;
  }

  function hide() {
    open = false;
    pinned = false;
  }

  const hover = (entering: boolean) => (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || pinned) return;
    if (entering) show(false);
    else hide();
  };

  function place() {
    if (!trigger || !popup) return;
    const anchor = trigger.getBoundingClientRect();
    const width = popup.offsetWidth;
    const fullHeight = unclippedHeight(popup);
    const fitsBeside = anchor.right + GAP_PX + width <= innerWidth - EDGE_PX;
    if (fitsBeside) placeBeside(anchor, fullHeight);
    else placeBelowOrAbove(anchor, width, fullHeight);
  }

  function placeBeside(anchor: DOMRect, fullHeight: number) {
    left = anchor.right + GAP_PX;
    maxHeight = screenRoom();
    top = topOnScreen(anchor.top - GAP_PX, Math.min(fullHeight, maxHeight));
  }

  function placeBelowOrAbove(anchor: DOMRect, width: number, fullHeight: number) {
    const roomBelow = innerHeight - anchor.bottom - 2 * EDGE_PX;
    const roomAbove = anchor.top - 2 * EDGE_PX;
    const goesBelow = fullHeight <= roomBelow || roomBelow >= roomAbove;
    left = Math.max(EDGE_PX, Math.min(anchor.left - EDGE_PX, innerWidth - width - EDGE_PX));
    maxHeight = Math.min(goesBelow ? roomBelow : roomAbove, screenRoom());
    const height = Math.min(fullHeight, maxHeight);
    top = topOnScreen(goesBelow ? anchor.bottom + EDGE_PX : anchor.top - EDGE_PX - height, height);
  }

  const screenRoom = () => innerHeight - 2 * EDGE_PX;

  const unclippedHeight = (element: HTMLElement) => element.scrollHeight + element.offsetHeight - element.clientHeight;

  const topOnScreen = (wanted: number, height: number) =>
    Math.max(EDGE_PX, Math.min(wanted, innerHeight - height - EDGE_PX));

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    hide();
    trigger?.focus();
  }

  function closeOnOutsidePress(event: PointerEvent) {
    const target = event.target as Node;
    if (!trigger?.contains(target) && !popup?.contains(target)) hide();
  }

  $effect(() => {
    if (!open || !popup) return;
    place();
    addEventListener('scroll', place, true);
    addEventListener('resize', place);
    addEventListener('keydown', closeOnEscape, true);
    addEventListener('pointerdown', closeOnOutsidePress, true);
    return () => {
      removeEventListener('scroll', place, true);
      removeEventListener('resize', place);
      removeEventListener('keydown', closeOnEscape, true);
      removeEventListener('pointerdown', closeOnOutsidePress, true);
    };
  });
</script>

<button
  bind:this={trigger}
  type="button"
  class="qmark"
  aria-label={title}
  aria-expanded={open}
  aria-controls={id}
  onclick={() => (open && pinned ? hide() : show(true))}
  onpointerenter={hover(true)}
  onpointerleave={hover(false)}>?</button
>
{#if open}
  <Portal>
    <div
      bind:this={popup}
      {id}
      class="example-popup"
      role="dialog"
      aria-label={title}
      style:left="{left}px"
      style:top="{top}px"
      style:max-height={maxHeight === undefined ? undefined : `${maxHeight}px`}
    >
      <p class="title">{title}</p>
      <img src={example.src} alt={example.caption} onload={place} />
      <p class="caption">{example.caption}</p>
    </div>
  </Portal>
{/if}

<style>
  .qmark {
    display: inline-grid;
    place-items: center;
    width: 24px;
    height: 24px;
    min-height: 24px;
    margin-left: var(--space-half);
    padding: 0;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    background: var(--raised);
    color: var(--ink-2);
    font: 700 12px/1 var(--font-ui);
    vertical-align: middle;
    box-shadow: none;
  }
  .qmark[aria-expanded='true'] {
    border-color: var(--ink-2);
    background: var(--paper);
  }
  @media (hover: hover) {
    .qmark:hover:not(:disabled) {
      border-color: var(--ink-2);
      background: var(--paper);
      box-shadow: none;
      transform: none;
    }
  }
  @media (max-width: 40rem) {
    .qmark {
      isolation: isolate;
      width: 44px;
      height: 44px;
      min-height: 44px;
      margin: -10px -10px -10px -6px;
      border-color: transparent;
      background: none;
    }
    .qmark::before {
      content: '';
      position: absolute;
      inset: 10px;
      z-index: -1;
      border: 1px solid var(--line-strong);
      border-radius: 50%;
      background: var(--raised);
    }
    .qmark[aria-expanded='true'] {
      border-color: transparent;
      background: none;
    }
    .qmark[aria-expanded='true']::before {
      border-color: var(--ink-2);
      background: var(--paper);
    }
  }
  .example-popup {
    position: fixed;
    z-index: 60;
    box-sizing: border-box;
    width: min(30rem, calc(100vw - 16px));
    overflow-y: auto;
    padding: 12px 14px;
    background: var(--raised);
    border: 1px solid var(--line-strong);
    border-radius: var(--radius);
    box-shadow: var(--e3);
    font-size: 13px;
    line-height: 1.45;
  }
  .title {
    margin: 0 0 6px;
    font: 600 13px/1.3 var(--font-ui);
  }
  img {
    display: block;
    width: 100%;
    border: 1px solid var(--line);
    border-radius: var(--radius-xs);
  }
  .caption {
    margin: var(--space-1) 0 0;
    color: var(--muted);
  }
</style>
