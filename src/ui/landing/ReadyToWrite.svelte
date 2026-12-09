<script lang="ts">
  import PrintedSheet from './PrintedSheet.svelte';
  import Tablet from './Tablet.svelte';
  import { firstWorkingSpaceTop, pointOnDesk, printedPage, SHEET, TABLET, tabletPage } from './desk';
  import { reveal } from './reveal';

  const VIEW = { x: -16, y: -4, width: 474, height: 318 };
  const SHEET_AT = { x: 0, y: 0 };
  const TABLET_AT = { x: 238, y: 26 };
  const PENCIL = { at: { x: 34, y: 280 }, angle: -11 };

  const paperWorkingSpace = pointOnDesk(SHEET, SHEET_AT, { x: 0, y: firstWorkingSpaceTop(printedPage) * SHEET.mmPerPt });
  const tabletWorkingSpace = pointOnDesk(TABLET, TABLET_AT, {
    x: TABLET.width,
    y: TABLET.screen.y + firstWorkingSpaceTop(tabletPage) * TABLET.screen.mmPerPt,
  });
  const levelWith = (deskY: number) => (deskY - VIEW.y) / VIEW.width;

  const STACK = { width: 162, sheetAt: { x: 8, y: 30 }, tabletAt: { x: 52, y: 240 } };
  const STACK_PENCIL = { at: { x: 10, y: 292 }, angle: -26 };
  const FADE_DOWN_TABLET_MM = 96;
  const FADE_LENGTH_MM = 22;
  const TABLET_NOTE_BELOW_SHEET_MM = 9;
  const STACK_FADE_FROM = STACK.tabletAt.y + FADE_DOWN_TABLET_MM;
  const STACK_HEIGHT = STACK_FADE_FROM + FADE_LENGTH_MM;
  const STACK_PAPER_WORKING_SPACE = pointOnDesk(SHEET, STACK.sheetAt, {
    x: SHEET.width,
    y: firstWorkingSpaceTop(printedPage) * SHEET.mmPerPt,
  });
  const STACK_SHEET_FOOT = STACK.sheetAt.y + SHEET.height + TABLET_NOTE_BELOW_SHEET_MM;
  const percentOf = (value: number, whole: number) => `${(value / whole) * 100}%`;
</script>

<section id="ready" class="ready" aria-labelledby="ready-title">
  <div class="head">
    <h2 id="ready-title" use:reveal>Ready to write on</h2>
    <p class="line" use:reveal={1}>Print it, or open it on a tablet. You choose how much room each question gets, and how it’s ruled.</p>
  </div>

  <div class="drawing" use:reveal={2}>
    <div class="desk" style:--stack-ratio="{STACK.width} / {STACK_HEIGHT}">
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
      <svg class="stack-scene" viewBox="0 0 {STACK.width} {STACK_HEIGHT}" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="stack-fade" gradientUnits="userSpaceOnUse" x1="0" y1={STACK_FADE_FROM} x2="0" y2={STACK_HEIGHT}>
            <stop offset="0" stop-color="#fff" />
            <stop offset="1" stop-color="#000" />
          </linearGradient>
          <mask id="stack-fade-mask" maskUnits="userSpaceOnUse" x="-40" y="-40" width={STACK.width + 120} height={STACK_HEIGHT + 80}>
            <rect x="-40" y="-40" width={STACK.width + 120} height={STACK_HEIGHT + 80} fill="url(#stack-fade)" />
          </mask>
        </defs>
        <g mask="url(#stack-fade-mask)">
          <g transform="translate({STACK.sheetAt.x} {STACK.sheetAt.y})">
            <PrintedSheet pencilAt={STACK_PENCIL.at} pencilAngle={STACK_PENCIL.angle} />
          </g>
          <g transform="translate({STACK.tabletAt.x} {STACK.tabletAt.y})">
            <Tablet />
          </g>
        </g>
        <path class="tick" d="M{STACK.width - 26} 24 L{STACK.width - 38} {STACK_PAPER_WORKING_SPACE.y + 4}" />
        <path class="tick" d="M{STACK.tabletAt.x - 3} {STACK_SHEET_FOOT + 24} L{STACK.tabletAt.x + 26} {STACK_SHEET_FOOT + 18}" />
      </svg>
      <p
        class="note tablet-note"
        style:--level={levelWith(tabletWorkingSpace.y)}
        style:--stack-top={percentOf(STACK_SHEET_FOOT, STACK_HEIGHT)}
        style:--stack-width={percentOf(STACK.tabletAt.x - 3, STACK.width)}
      >
        <strong>On a tablet</strong>
        Grid, half a page each.
      </p>
    </div>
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

  .stack-scene {
    display: none;
  }

  @media (max-width: 52rem) {
    .ready {
      margin-top: 72px;
    }
    .head {
      grid-template-columns: 1fr;
      gap: 12px;
    }
    .drawing {
      margin: 28px -32px 0;
      padding: 0 32px 24px;
      overflow-x: clip;
    }
    .desk {
      display: block;
      position: relative;
      left: -3rem;
      max-width: 23rem;
      aspect-ratio: var(--stack-ratio);
      margin: 0 auto;
    }
    .scene {
      display: none;
    }
    .stack-scene {
      display: block;
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .tick {
      fill: none;
      stroke: color-mix(in srgb, var(--control) 80%, transparent);
      stroke-width: 1;
      stroke-dasharray: 3 3;
      vector-effect: non-scaling-stroke;
    }
    .note {
      position: absolute;
      margin: 0;
      font-size: 14px;
    }
    .note strong {
      font-size: 17px;
      white-space: nowrap;
    }
    .note::after {
      display: none;
    }
    .paper-note {
      top: 0;
      right: 0;
      width: 52%;
    }
    .tablet-note {
      top: var(--stack-top);
      left: 0;
      width: var(--stack-width);
    }
  }

  @media (max-width: 40rem) {
    .drawing {
      margin-inline: -20px;
      padding-inline: 0;
    }
    .desk {
      left: 0;
      max-width: 25rem;
    }
    .paper-note {
      right: 20px;
    }
    .tablet-note {
      left: 20px;
      width: calc(var(--stack-width) - 20px);
    }
    .note strong {
      font-size: 16px;
    }
  }
</style>
