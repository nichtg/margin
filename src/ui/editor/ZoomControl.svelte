<script lang="ts">
  import Icon from '../Icon.svelte';
  import { MAX_ZOOM, MIN_ZOOM, zoomStep } from './editor';
  import ToolButton from './ToolButton.svelte';

  interface Props {
    zoom: number;
    disabled?: boolean;
  }

  let { zoom = $bindable(), disabled = false }: Props = $props();
</script>

<div class="zoomer">
  <ToolButton label="Zoom out" keys="-" disabled={disabled || zoom <= MIN_ZOOM} onclick={() => (zoom = zoomStep(zoom, -1))}>
    <Icon name="minus" size={18} />
  </ToolButton>
  <span class="zoom">{zoom}%</span>
  <ToolButton label="Zoom in" keys="+" disabled={disabled || zoom >= MAX_ZOOM} onclick={() => (zoom = zoomStep(zoom, 1))}>
    <Icon name="plus" size={18} />
  </ToolButton>
</div>

<style>
  .zoomer {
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
