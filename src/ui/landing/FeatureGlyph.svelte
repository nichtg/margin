<script lang="ts">
  import type { FeatureDrawing } from './marginNotes';

  let { drawing }: { drawing: FeatureDrawing } = $props();
</script>

<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">
  {#if drawing === 'share'}
    <rect x="2.5" y="4" width="10" height="13" rx="1.2" />
    <path class="faint" d="M5 8h5M5 11h5" />
    <path class="gesture" d="M11 20h10M18.2 17.2 21 20l-2.8 2.8" />
  {:else if drawing === 'batch'}
    <path d="M7 5.5V3h13.5v14H18M4.5 8V5.5H18v14h-2.5" />
    <rect x="2" y="8" width="13.5" height="14" rx="1" />
    <path class="gesture" d="M8.8 11v7M6.2 15.6l2.6 2.6 2.6-2.6" />
  {:else}
    <rect x="2" y="4" width="20" height="13.5" rx="1.5" />
    <path d="M8 21h8" />
    <path class="gesture" d="M9.2 10.3h5.6v4H9.2zM10.3 10.3V9a1.7 1.7 0 0 1 3.4 0v1.3" />
  {/if}
</svg>

<style>
  svg {
    display: block;
    fill: none;
    stroke: var(--control);
    stroke-width: 1.25;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .gesture {
    stroke: var(--ink-2);
  }
  .faint {
    opacity: 0.7;
  }
</style>
