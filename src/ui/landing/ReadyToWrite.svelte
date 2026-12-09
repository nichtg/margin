<script lang="ts">
  import PrintedSheet from './PrintedSheet.svelte';
  import Tablet from './Tablet.svelte';
  import { printedPage, SHEET, sheetPointOnDesk, TABLET, tabletPage, tabletPointOnDesk, workingSpaceTop } from './desk';
  import { reveal } from './reveal';

  const VIEW = { x: -16, y: -4, width: 474, height: 318 };
  const SHEET_AT = { x: 0, y: 0 };
  const TABLET_AT = { x: 238, y: 26 };
  const PENCIL = { at: { x: 34, y: 280 }, angle: -11 };

  const paperWorkingSpace = sheetPointOnDesk(SHEET_AT, { x: 0, y: workingSpaceTop(printedPage) * SHEET.mmPerPt });
  const tabletWorkingSpace = tabletPointOnDesk(TABLET_AT, {
    x: TABLET.width,
    y: TABLET.screen.y + workingSpaceTop(tabletPage) * TABLET.screen.mmPerPt,
  });
  const levelWith = (deskY: number) => (deskY - VIEW.y) / VIEW.width;
</script>

<section id="ready" class="ready" aria-labelledby="ready-title">
  <div class="head">
    <h2 id="ready-title" use:reveal>Ready to write on</h2>
    <p class="line" use:reveal={1}>Print it, or open it on a tablet. You choose how much room each question gets, and how it’s ruled.</p>
  </div>

  <div class="desk" use:reveal={2}>
    <p class="note paper-note" style:--level={levelWith(paperWorkingSpace.y)}>
      <strong>Printed on A4</strong>
      Lined, a quarter page each.
    </p>
    <svg class="scene" viewBox="{VIEW.x} {VIEW.y} {VIEW.width} {VIEW.height}" aria-hidden="true" focusable="false">
      <g transform="translate({SHEET_AT.x} {SHEET_AT.y})">
        <PrintedSheet pencilAt={PENCIL.at} pencilAngle={PENCIL.angle} />
      </g>
      <g transform="translate({TABLET_AT.x} {TABLET_AT.y})">
        <Tablet />
      </g>
    </svg>
    <p class="note tablet-note" style:--level={levelWith(tabletWorkingSpace.y)}>
      <strong>On a tablet</strong>
      Grid, half a page each.
    </p>
  </div>
</section>

<style>
  .ready {
    --desk-frame: color-mix(in srgb, var(--ink) 55%, transparent);
    --note-column: 11.5rem;
    --desk-gap: 24px;
    margin-top: 112px;
  }
  .head {
    display: grid;
    grid-template-columns: 17rem minmax(0, 1fr);
    gap: 16px 48px;
    align-items: baseline;
  }
  .head h2 {
    margin: 0;
  }
  .line {
    max-width: 34rem;
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--muted);
  }

  .desk {
    container-type: inline-size;
    display: grid;
    grid-template-columns: var(--note-column) minmax(0, 1fr) var(--note-column);
    gap: 0 var(--desk-gap);
    align-items: start;
    margin-top: 48px;
  }
  .scene {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }

  .note {
    margin: calc((100cqw - 2 * var(--note-column) - 2 * var(--desk-gap)) * var(--level)) 0 0;
    font: italic 400 15px/1.5 var(--font-display);
    color: var(--ink-2);
  }
  .note strong {
    display: block;
    margin-bottom: 4px;
    font: italic 500 18px/1.3 var(--font-display);
    color: var(--ink);
  }
  .paper-note {
    text-align: right;
  }
  .note::after {
    content: '';
    display: block;
    width: 48px;
    margin-top: 12px;
    border-top: 1px dashed color-mix(in srgb, var(--control) 80%, transparent);
  }
  .paper-note::after {
    margin-left: auto;
  }

  @media (max-width: 52rem) {
    .ready {
      margin-top: 72px;
    }
    .head {
      grid-template-columns: 1fr;
      gap: 12px;
    }
    .desk {
      grid-template-columns: 1fr 1fr;
      gap: 16px var(--desk-gap);
      margin-top: 32px;
    }
    .scene {
      grid-column: 1 / -1;
      grid-row: 1;
    }
    .note {
      margin: 0;
    }
    .note::after {
      display: none;
    }
    .paper-note {
      text-align: left;
    }
  }
</style>
