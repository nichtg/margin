<script lang="ts">
  import FeatureGlyph from './FeatureGlyph.svelte';
  import { brace, bracket, leaders, marks, NOTES_LEFT, notes, SPREAD_HEIGHT, STACK_ROOM, workingSpace } from './marginNotes';
  import { PAGE_WIDTH, type PaperMode, shownHeight } from './paper';
  import PaperPage from './PaperPage.svelte';
  import WorkingSpaceLabel from './WorkingSpaceLabel.svelte';

  let {
    mode,
    onpick,
    picture = $bindable(),
  }: { mode: PaperMode; onpick: (choice: PaperMode) => void; picture?: HTMLElement } = $props();
</script>

<div
  class="spread"
  class:worksheet={mode === 'worksheet'}
  style:--page-pt={PAGE_WIDTH}
  style:--notes-left-pt={NOTES_LEFT}
  style:--spread-height-pt={SPREAD_HEIGHT}
  style:--stack-pt={STACK_ROOM}
  style:--shown-pt={shownHeight}
>
  <div class="frame" bind:this={picture}>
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
          aria-hidden="true">{mark.number}</span
        >
      {/each}
      <WorkingSpaceLabel shown={mode === 'worksheet'} />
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

  <div class="under">
    <div class="toggle" class:right={mode === 'worksheet'} role="group" aria-label="Show the paper as">
      <span class="knob" aria-hidden="true"></span>
      <button type="button" class:on={mode === 'source'} aria-pressed={mode === 'source'} onclick={() => onpick('source')}>Source PDF</button>
      <button type="button" class:on={mode === 'worksheet'} aria-pressed={mode === 'worksheet'} onclick={() => onpick('worksheet')}
        >Worksheet</button
      >
    </div>
    <span class="caption" aria-hidden="true">tutorial-3.pdf, page 1</span>
  </div>

  <ol id="features" class="notes" role="list" aria-label="Features">
    {#each notes as note, i (note.title)}
      <li class="note" class:shown-in-picture={note.narrowForm.kind === 'pictureLabel'} style:--top={note.top}>
        <span class="pin" aria-hidden="true">{i + 1}</span>
        {#if note.narrowForm.kind === 'drawing'}
          <span class="drawing"><FeatureGlyph drawing={note.narrowForm.drawing} /></span>
        {/if}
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
    width: calc(var(--notes-left-pt) * var(--pt) + var(--notes-width));
    height: calc(var(--spread-height-pt) * var(--pt));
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
    border: 1.5px solid color-mix(in srgb, var(--warn) 55%, transparent);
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
    width: calc(var(--notes-left-pt) * var(--pt));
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

  .under {
    position: absolute;
    left: 0;
    width: var(--page-width);
    top: calc((var(--stack-pt) + var(--shown-pt)) * var(--pt) + 14px);
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
  }
  .caption {
    font: italic 14px/1.4 var(--font-display);
    color: var(--muted);
  }
  .toggle {
    position: relative;
    display: grid;
    grid-template-columns: 1fr 1fr;
    padding: 3px;
    background: var(--sunken);
    border-radius: var(--radius-sm);
  }
  .toggle button {
    position: relative;
    z-index: 1;
    height: 34px;
    min-height: 0;
    padding: 0 16px;
    border: 0;
    border-radius: var(--radius-xs);
    background: transparent;
    box-shadow: none;
    color: var(--muted);
    font: 500 13px/1 var(--font-ui);
    white-space: nowrap;
    cursor: pointer;
    transition: color var(--base);
  }
  .toggle button.on {
    color: var(--accent-ink);
  }
  .toggle button:active {
    background: transparent;
    box-shadow: none;
    transform: none;
  }
  .toggle button:focus-visible {
    outline-offset: -2px;
    box-shadow: inset 0 0 0 4px var(--accent);
  }
  .knob {
    position: absolute;
    top: 3px;
    bottom: 3px;
    left: 3px;
    width: calc(50% - 3px);
    background: var(--accent);
    border-radius: var(--radius-xs);
    transition: transform var(--slow) var(--ease-out);
  }
  .toggle.right .knob {
    transform: translateX(100%);
  }
  @media (hover: hover) {
    .toggle button:hover:not(:disabled) {
      background: transparent;
      box-shadow: none;
      transform: none;
      color: var(--ink);
    }
    .toggle button.on:hover:not(:disabled) {
      color: var(--accent-ink);
    }
  }

  .notes {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .note {
    position: absolute;
    left: calc(var(--notes-left-pt) * var(--pt) - 10px);
    right: 0;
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
  .drawing {
    display: none;
  }

  @media (max-width: 52rem) {
    .spread {
      --crop-width-pt: 540;
      --crop-height-pt: 450;
      --crop-top-pt: 20;
      --right-fade-from: 0.8;
      --bottom-fade-from: 0.94;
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
      padding-top: calc(100% * var(--crop-top-pt) / var(--crop-width-pt));
      box-sizing: border-box;
      overflow: hidden;
      mask-image:
        linear-gradient(to right, var(--ink) calc(var(--right-fade-from) * 100%), transparent),
        linear-gradient(to bottom, var(--ink) calc(var(--bottom-fade-from) * 100%), transparent);
      mask-composite: intersect;
    }
    .pagebox {
      width: calc(100% * var(--page-pt) / var(--crop-width-pt));
    }
    .pin,
    .bracket,
    .leaders {
      display: none;
    }
    .under {
      position: static;
      width: auto;
      margin-top: 12px;
      flex-wrap: wrap;
    }
    .notes {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 24px;
      margin-top: 28px;
      scroll-margin-top: 96px;
    }
    .note {
      position: static;
      grid-template-columns: 28px 1fr;
      gap: 16px;
    }
    .note.shown-in-picture {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .note p {
      margin: 0;
    }
    .drawing {
      display: block;
      margin-top: 1px;
    }
  }
  @media (max-width: 40rem) {
    .spread {
      --crop-width-pt: 360;
    }
    .notes {
      grid-template-columns: 1fr;
    }
    .toggle {
      flex: 1;
    }
    .toggle button {
      height: 44px;
      padding: 0 12px;
    }
  }
</style>
