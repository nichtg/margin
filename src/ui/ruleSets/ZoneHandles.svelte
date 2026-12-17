<script lang="ts">
  import { dragBand, type ManualZones } from './preview';

  interface Props {
    zones: ManualZones;
    page: number;
    onmove: (zones: ManualZones) => void;
  }

  let { zones, page, onmove }: Props = $props();

  const KEY_STEP = 0.005;

  type Edge = 'top' | 'bottom';

  const edges = $derived([
    { edge: 'top' as const, at: zones.top, value: zones.top },
    { edge: 'bottom' as const, at: 1 - zones.bottom, value: zones.bottom },
  ]);

  let dragging: { edge: Edge; page: HTMLElement } | null = null;

  function startDrag(event: PointerEvent, edge: Edge) {
    const handle = event.currentTarget as HTMLElement;
    handle.setPointerCapture(event.pointerId);
    dragging = { edge, page: handle.parentElement as HTMLElement };
    event.preventDefault();
  }

  function moveDrag(event: PointerEvent) {
    if (!dragging) return;
    const rect = dragging.page.getBoundingClientRect();
    onmove(dragBand(zones, dragging.edge, (event.clientY - rect.top) / rect.height));
  }

  function nudge(event: KeyboardEvent, edge: Edge) {
    const step = { ArrowUp: -KEY_STEP, ArrowDown: KEY_STEP }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const y = edge === 'top' ? zones.top + step : 1 - zones.bottom + step;
    onmove(dragBand(zones, edge, y));
  }

  const pct = (fraction: number) => `${fraction * 100}%`;
  const percent = (fraction: number) => Math.round(fraction * 1000) / 10;
</script>

{#each edges as h (h.edge)}
  <div
    class="handle {h.edge}"
    style:top={pct(h.at)}
    role="slider"
    tabindex="0"
    aria-label="{h.edge === 'top' ? 'Top' : 'Bottom'} ignore zone edge, page {page}"
    aria-orientation="vertical"
    aria-valuemin={0}
    aria-valuemax={90}
    aria-valuenow={percent(h.value)}
    aria-valuetext="{percent(h.value)}% of the page"
    onpointerdown={(e) => startDrag(e, h.edge)}
    onpointermove={moveDrag}
    onpointerup={() => (dragging = null)}
    onpointercancel={() => (dragging = null)}
    onkeydown={(e) => nudge(e, h.edge)}
  >
    <span class="grip" aria-hidden="true"></span>
    <span class="zlabel" aria-hidden="true">Ignored · {percent(h.value)}%</span>
  </div>
{/each}

<style>
  .handle {
    position: absolute;
    left: 0;
    right: 0;
    height: 16px;
    margin-top: -8px;
    cursor: ns-resize;
    touch-action: none;
  }
  .grip {
    position: absolute;
    left: 50%;
    top: 0;
    width: 44px;
    height: 16px;
    margin-left: -22px;
    box-sizing: border-box;
    border: 1px solid var(--control);
    border-radius: 999px;
    background: var(--raised)
      repeating-linear-gradient(to right, transparent 0 15px, var(--control) 15px 16px, transparent 16px 19px, var(--control) 19px 20px, transparent 20px 23px, var(--control) 23px 24px, transparent 24px)
      center / 100% 8px no-repeat;
    box-shadow: var(--press-edge);
    transition:
      border-color var(--fast),
      box-shadow var(--fast);
  }
  .zlabel {
    position: absolute;
    left: calc(50% + 32px);
    padding: 2px 8px;
    background: var(--raised);
    border-radius: 999px;
    box-shadow: 0 0 0 1px var(--line);
    color: var(--muted);
    font: 500 11px/1.3 var(--font-ui);
    white-space: nowrap;
  }
  .handle.top .zlabel {
    bottom: 12px;
  }
  .handle.bottom .zlabel {
    top: 12px;
  }
  .handle:focus-visible {
    outline-offset: 0;
  }
  .handle:focus-visible .grip {
    border-color: var(--ink);
    box-shadow: var(--e2);
  }
  @media (hover: hover) {
    .handle:hover .grip {
      border-color: var(--ink);
      box-shadow: var(--e2);
    }
  }
</style>
