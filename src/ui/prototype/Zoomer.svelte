<script lang="ts">
  // PROTOTYPE, throwaway: the Question Editor's zoom control, for the rule set preview.
  import { Toolbar, Tooltip } from 'bits-ui';
  import { MediaQuery } from 'svelte/reactivity';
  import { MEDIA } from '../breakpoints';
  import { isShortcut, MAX_ZOOM, MIN_ZOOM, zoomStep } from '../editor/editor';
  import ToolButton from '../editor/ToolButton.svelte';
  import Icon from '../Icon.svelte';

  let { zoom = $bindable() }: { zoom: number } = $props();
  const narrow = new MediaQuery(MEDIA.narrowEditor);

  function onkey(e: KeyboardEvent) {
    if (narrow.current || !isShortcut(e)) return;
    if (e.key === '-') zoom = zoomStep(zoom, -1);
    else if (e.key === '+' || e.key === '=') zoom = zoomStep(zoom, 1);
    else return;
    e.preventDefault();
  }
</script>

<svelte:window onkeydown={onkey} />

{#if !narrow.current}
  <Tooltip.Provider delayDuration={400}>
    <Toolbar.Root aria-label="Preview zoom" class="proto-zoomer">
      <ToolButton label="Zoom out" keys="-" disabled={zoom <= MIN_ZOOM} onclick={() => (zoom = zoomStep(zoom, -1))}><Icon name="minus" size={18} /></ToolButton>
      <span class="zoom">{zoom}%</span>
      <ToolButton label="Zoom in" keys="+" disabled={zoom >= MAX_ZOOM} onclick={() => (zoom = zoomStep(zoom, 1))}><Icon name="plus" size={18} /></ToolButton>
    </Toolbar.Root>
  </Tooltip.Provider>
{/if}

<style>
  :global(.proto-zoomer) {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .zoom {
    width: 44px;
    text-align: center;
    font-size: 13px;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
</style>
