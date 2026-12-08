<script lang="ts">
  import {
    brace,
    bracket,
    leaders,
    marks,
    NOTES_LEFT,
    notes,
    PAGE_WIDTH,
    SPREAD_HEIGHT,
    STACK_ROOM,
    workingSpace,
  } from './marginNotes';
  import { type PaperMode, shownHeight } from './paper';
  import PaperPage from './PaperPage.svelte';

  let { mode, onpick }: { mode: PaperMode; onpick: (choice: PaperMode) => void } = $props();

  const firstWholePageNote = notes.findIndex((note) => note.wholePage);
</script>

<div
  class="spread"
  class:worksheet={mode === 'worksheet'}
  style:--page-pt={PAGE_WIDTH}
  style:--notes-left={NOTES_LEFT}
  style:--spread-pt={SPREAD_HEIGHT}
  style:--stack-pt={STACK_ROOM}
  style:--shown-pt={shownHeight}
>
  <div class="frame">
    <div class="pagebox">
      <div class="sheet back" aria-hidden="true"></div>
      <div class="sheet middle" aria-hidden="true"></div>
      <div class="front"><PaperPage {mode} /></div>
      <span
        class="bracket"
        style:--left={bracket.left}
        style:--width={bracket.width}
        style:--top={workingSpace.top}
        style:--bottom={workingSpace.bottom}
        aria-hidden="true"
      ></span>
      {#each marks as mark (mark.number)}
        <span
          class="pin"
          class:hidden={mark.worksheetOnly && mode !== 'worksheet'}
          style:--x={mark.x}
          style:--y={mark.y(mode)}
          style:--phone-x={mark.phoneX}
          style:--phone-y={mark.phoneY}
          aria-hidden="true">{mark.number}</span
        >
      {/each}
    </div>
  </div>

  <svg class="leaders" viewBox="0 0 {NOTES_LEFT} {SPREAD_HEIGHT}" aria-hidden="true" focusable="false">
    <path class="brace" d={brace} vector-effect="non-scaling-stroke" />
    {#each leaders as leader, i (i)}
      <path
        class:hidden={leader.worksheetOnly && mode !== 'worksheet'}
        class:tick={leader.wholePage}
        style:d={`path("${leader.path(mode)}")`}
        vector-effect="non-scaling-stroke"
      />
    {/each}
  </svg>

  <div class="toggle f-seg" role="group" aria-label="Show the paper as">
    <button type="button" aria-pressed={mode === 'source'} onclick={() => onpick('source')}>Source PDF</button>
    <button type="button" aria-pressed={mode === 'worksheet'} onclick={() => onpick('worksheet')}>Worksheet</button>
  </div>

  <ol id="features" class="notes" aria-label="Features">
    {#each notes as note, i (note.title)}
      {#if i === firstWholePageNote}
        <li class="about">About the whole worksheet</li>
      {/if}
      <li class="note" style:--top={note.top}>
        <span class="pin" aria-hidden="true">{i + 1}</span>
        <p><strong>{note.title}</strong> {note.body}</p>
      </li>
    {/each}
  </ol>
</div>

<style>
  .spread {
    --follow-first-block: 70ms;
    --after-blocks-settle: 520ms;
    --pt: calc(var(--page-width) / var(--page-pt));
    position: relative;
    width: calc(var(--notes-left) * var(--pt) + var(--notes-width));
    height: calc(var(--spread-pt) * var(--pt));
  }
  .frame {
    position: absolute;
    left: 0;
    top: calc(var(--stack-pt) * var(--pt));
    width: var(--page-width);
  }
  .pagebox {
    --u: calc(100cqw / var(--page-pt));
    position: relative;
    container-type: inline-size;
  }
  .front {
    position: relative;
    z-index: 2;
  }
  .sheet {
    position: absolute;
    inset: 0;
    background: var(--raised);
    border: 1px solid var(--line-strong);
    border-radius: 3px;
  }
  .middle {
    translate: calc(7 * var(--u)) calc(-7 * var(--u));
  }
  .back {
    translate: calc(14 * var(--u)) calc(-14 * var(--u));
    background: var(--surface);
  }

  .pin {
    box-sizing: border-box;
    display: inline-grid;
    place-items: center;
    width: 20px;
    height: 20px;
    border: 1px solid var(--control);
    border-radius: 50%;
    background: var(--paper);
    color: var(--ink-2);
    font: italic 500 12.5px/1 var(--font-display);
  }
  .pagebox .pin {
    position: absolute;
    z-index: 3;
    left: calc(var(--x) * var(--u));
    top: calc(var(--y) * var(--u));
    translate: -50% -50%;
    transition:
      top var(--slow) var(--ease-out) var(--follow-first-block),
      opacity var(--base) var(--after-blocks-settle);
  }
  .bracket {
    position: absolute;
    z-index: 3;
    left: calc(var(--left) * var(--u));
    width: calc(var(--width) * var(--u));
    top: calc(var(--top) * var(--u));
    height: calc((var(--bottom) - var(--top)) * var(--u));
    box-sizing: border-box;
    border: var(--bracket);
    border-left: 0;
    opacity: 0;
    transition: opacity var(--fast);
  }
  .worksheet .bracket {
    opacity: 1;
    transition: opacity var(--base) var(--after-blocks-settle);
  }
  .hidden {
    opacity: 0;
  }
  .pagebox .pin.hidden,
  .leaders path.hidden {
    transition: opacity var(--fast);
  }

  .leaders {
    position: absolute;
    z-index: 3;
    left: 0;
    top: 0;
    width: calc(var(--notes-left) * var(--pt));
    height: 100%;
    overflow: visible;
    pointer-events: none;
  }
  .leaders path {
    fill: none;
    stroke: color-mix(in srgb, var(--control) 80%, transparent);
    stroke-width: 1;
    stroke-dasharray: 3 3;
    transition:
      d var(--slow) var(--ease-out) var(--follow-first-block),
      opacity var(--base) var(--after-blocks-settle);
  }
  .leaders .brace,
  .leaders .tick {
    stroke: color-mix(in srgb, var(--control) 85%, transparent);
    stroke-dasharray: none;
    stroke-linecap: round;
  }
  .leaders .brace {
    stroke-width: 1.5;
    stroke-linejoin: round;
  }

  .toggle {
    position: absolute;
    left: 0;
    top: calc((var(--stack-pt) + var(--shown-pt)) * var(--pt) + 16px);
  }
  .toggle button {
    padding: 0 16px;
    white-space: nowrap;
  }

  .notes {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .note {
    position: absolute;
    left: calc(var(--notes-left) * var(--pt) - 10px);
    width: calc(var(--notes-width) + 10px);
    top: calc(var(--top) * var(--pt) - 10px);
    display: grid;
    grid-template-columns: 20px 1fr;
    gap: 12px;
    align-items: start;
  }
  .note p {
    margin: -3px 0 0;
    font: italic 400 15px/1.5 var(--font-display);
    color: var(--ink-2);
  }
  .note strong {
    display: block;
    margin-bottom: 4px;
    font: italic 500 18px/1.3 var(--font-display);
    color: var(--ink);
  }
  .about {
    display: none;
  }

  @media (max-width: 52rem) {
    .spread {
      --crop-width-pt: 360;
      --crop-height-pt: 310;
      width: auto;
      height: auto;
      display: flex;
      flex-direction: column;
    }
    .frame {
      position: relative;
      top: 0;
      width: 100%;
      aspect-ratio: var(--crop-width-pt) / var(--crop-height-pt);
      padding-top: 24px;
      box-sizing: border-box;
      overflow: hidden;
      mask-image: linear-gradient(to right, var(--ink) 80%, transparent), linear-gradient(to bottom, var(--ink) 72%, transparent);
      mask-composite: intersect;
    }
    .pagebox {
      width: max(100% * var(--page-pt) / var(--crop-width-pt), var(--page-pt) * var(--min-pt));
    }
    .pagebox .pin {
      left: calc(var(--phone-x) * var(--u));
      top: calc(var(--phone-y) * var(--u));
      width: 22px;
      height: 22px;
    }
    .bracket,
    .leaders {
      display: none;
    }
    .toggle {
      position: static;
      align-self: start;
      margin-top: 12px;
    }
    .notes {
      margin-top: 28px;
      border-top: 1px solid var(--line-strong);
    }
    .note {
      position: static;
      width: auto;
      padding: 14px 0;
      border-bottom: 1px solid var(--line);
    }
    .about {
      display: block;
      padding: 28px 0 8px;
      font: italic 400 15px/1.4 var(--font-display);
      color: var(--muted);
    }
  }
</style>
