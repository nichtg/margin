<svelte:options namespace="svg" />

<script lang="ts">
  import DeskWorksheet from './DeskWorksheet.svelte';
  import { printedPage, SHEET, type Point } from './desk';

  let { pencilAt, pencilAngle }: { pencilAt: Point; pencilAngle: number } = $props();
</script>

<g transform="rotate({SHEET.angle} {SHEET.width / 2} {SHEET.height / 2})">
  <g transform="scale({SHEET.mmPerPt})">
    <DeskWorksheet page={printedPage} />
  </g>
  <g class="pencil" transform="translate({pencilAt.x} {pencilAt.y}) rotate({pencilAngle})">
    <path d="M10 0H148L170 3.5 148 7H10Z" />
    <path d="M10 0H4A4 4 0 0 0 0 4V3A4 4 0 0 0 4 7H10" />
    <path d="M17 0V7M13.5 0V7M148 0V7" />
    <path class="facet" d="M17 2.3H148M17 4.7H148" />
    <path class="lead" d="M165 2.4L170 3.5 165 4.6Z" />
  </g>
</g>

<style>
  path {
    fill: var(--paper);
    stroke: var(--desk-frame);
    stroke-width: 1.25;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }
  .facet {
    fill: none;
    stroke: color-mix(in srgb, var(--ink) 25%, transparent);
    stroke-width: 1;
  }
  .lead {
    fill: var(--ink-2);
  }
</style>
