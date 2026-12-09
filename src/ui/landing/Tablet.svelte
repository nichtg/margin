<svelte:options namespace="svg" />

<script lang="ts">
  import DeskWorksheet from './DeskWorksheet.svelte';
  import { TABLET, tabletPage } from './desk';
  import { PAGE_HEIGHT, PAGE_WIDTH } from './paper';

  const STYLUS_GAP_MM = 2.5;
  const STYLUS_FROM_TOP_MM = 46;
  const { screen } = TABLET;
</script>

<g transform="rotate({TABLET.angle} {TABLET.width / 2} {TABLET.height / 2})">
  <rect class="body" width={TABLET.width} height={TABLET.height} rx={TABLET.radius} />
  <svg x={screen.x} y={screen.y} width={screen.width} height={screen.height} viewBox="0 0 {PAGE_WIDTH} {PAGE_HEIGHT}">
    <DeskWorksheet page={tabletPage} />
  </svg>
  <rect class="glass" x={screen.x} y={screen.y} width={screen.width} height={screen.height} rx="2" />
  <g class="stylus" transform="translate({TABLET.width + STYLUS_GAP_MM} {STYLUS_FROM_TOP_MM})">
    <path d="M0 0H8.4V150L5.4 163H3L0 150Z" />
    <path d="M0 150H8.4M0 116H8.4" />
  </g>
</g>

<style>
  rect,
  path {
    vector-effect: non-scaling-stroke;
  }
  .body {
    fill: var(--paper);
    stroke: var(--desk-frame);
    stroke-width: 1.5;
  }
  .glass {
    fill: none;
    stroke: var(--line-strong);
    stroke-width: 1;
  }
  .stylus path {
    fill: var(--paper);
    stroke: var(--desk-frame);
    stroke-width: 1.25;
    stroke-linejoin: round;
  }
</style>
