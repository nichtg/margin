<script lang="ts">
  import Icon from '../Icon.svelte';
  import { paper, type PaperBlock, type PaperLine } from './paper';

  const [partA, partB, next] = paper.blocks.filter((b) => /^Question [12]\b/.test(b.label ?? ''));
  const CROPPED_MARGIN = 40;
  const WIDTH = 330;
  const BRACKET_GAP_PT = 10;

  const bottomOf = (line: PaperLine) => line.top + line.size;
  const leftOut = partB.lines.filter((l) => l.top > partB.lines[0].top + 1);
  const kept = partB.lines.filter((l) => !leftOut.includes(l));
  const leftOutTop = leftOut[0].top;
  const leftOutBottom = Math.max(...leftOut.map(bottomOf));
  const handleAt = (Math.max(...kept.map(bottomOf)) + leftOutTop) / 2;
  const cut = partB.source.bottom - partB.source.top - handleAt;
  const bracketX = Math.min(...leftOut.map((l) => l.x)) - CROPPED_MARGIN - BRACKET_GAP_PT;

  let visible = $state(false);
  function watch(node: HTMLElement) {
    if (typeof IntersectionObserver !== 'function') return;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.3 });
    io.observe(node);
    return { destroy: () => io.disconnect() };
  }
</script>

{#snippet block(b: PaperBlock, leftOutFrom = Infinity)}
  <div class="block" style:--tall={b.source.bottom - b.source.top}>
    {#each b.lines as line, j (j)}
      <span
        class="line"
        class:bold={line.bold}
        class:left-out={line.top >= leftOutFrom}
        style:--x={line.x - CROPPED_MARGIN}
        style:--y={line.top}
        style:--size={line.size}>{line.text}</span
      >
    {/each}
    {#if leftOutFrom !== Infinity}
      <span class="bracket" style:--x={bracketX} style:--y={leftOutTop} style:--tall={leftOutBottom - leftOutTop}></span>
    {/if}
  </div>
{/snippet}

<div class="demo" class:play={visible} use:watch aria-hidden="true">
  <div class="page" style:--w={WIDTH}>
    <div class="q1">
      {@render block(partA)}
      <div class="ws ws-a"></div>
      {@render block(partB, leftOutTop)}
      <div class="frame" style:--cut={cut}>
        <div class="handle">
          <span class="grip">End of question 1</span>
          <span class="cursor"><Icon name="pointer" size={18} /></span>
        </div>
      </div>
    </div>
    <div class="ws"></div>
    <div class="q2">{@render block(next)}</div>
    <span class="merged">(b) builds on (a), so they share one space</span>
  </div>
</div>

<style>
  .demo {
    --run: 9s;
    --runs: 2;
    --frame-pad: 4px;
    --ws-height: 26px;
    --min-pt: 1px;
    display: grid;
    place-items: center;
    padding: var(--space-4) var(--space-3);
    border: 1.5px dashed color-mix(in srgb, var(--control) 55%, transparent);
    border-radius: var(--radius);
  }
  .page {
    position: relative;
    width: min(340px, 100%);
    padding: 20px 0 52px;
    box-sizing: border-box;
    container-type: inline-size;
    background: var(--paper);
    color: var(--ink);
    border-radius: 3px;
    outline: 1px solid var(--line-strong);
    outline-offset: -1px;
    overflow: clip;
    font-family: var(--font-display);
  }
  .q1,
  .q2,
  .page > .ws,
  .merged {
    --pt: max(var(--min-pt), 100cqw / var(--w));
  }
  .q1 {
    position: relative;
    margin: 0 8px;
    padding: var(--frame-pad) 0;
  }
  .q2 {
    margin: 0 8px;
  }
  .block {
    position: relative;
    height: calc(var(--tall) * var(--pt));
  }
  .line {
    position: absolute;
    left: calc(var(--x) * var(--pt) - 8px);
    top: calc(var(--y) * var(--pt));
    font-size: calc(var(--size) * var(--pt));
    line-height: 1;
    white-space: nowrap;
    z-index: 1;
  }
  .bold {
    font-weight: 700;
  }
  .bracket {
    position: absolute;
    left: calc(var(--x) * var(--pt) - 8px);
    top: calc(var(--y) * var(--pt));
    width: 6px;
    height: calc(var(--tall) * var(--pt));
    box-sizing: border-box;
    border: 1.5px solid color-mix(in srgb, var(--warn) 55%, transparent);
    border-right: 0;
    opacity: 0;
  }
  .ws {
    height: var(--ws-height);
    margin: 4px calc(16 * var(--pt)) 6px;
    background: var(--ws-pattern);
    border: 1px dashed color-mix(in srgb, var(--accent) 40%, transparent);
    border-radius: var(--radius-xs);
  }
  .ws-a {
    height: 0;
    margin-block: 0;
    opacity: 0;
  }
  .frame {
    --left-out-edge: calc(var(--cut) * var(--pt) + var(--frame-pad));
    position: absolute;
    inset: 0;
    border-radius: var(--radius-xs);
    outline: 1.5px solid var(--accent);
    background: color-mix(in srgb, var(--highlight) 28%, transparent);
  }
  .handle {
    position: absolute;
    left: 0;
    right: 0;
    bottom: -1px;
    border-top: 2px solid var(--accent);
    z-index: 2;
  }
  .grip {
    position: absolute;
    right: 12px;
    top: 5px;
    padding: 2px 8px;
    border-radius: var(--radius-xs);
    background: var(--accent);
    color: var(--accent-ink);
    font: 500 11px/16px var(--font-ui);
    white-space: nowrap;
  }
  .cursor {
    position: absolute;
    right: 56px;
    top: -9px;
    color: var(--ink);
  }
  .cursor :global(svg) {
    fill: var(--paper);
  }
  .merged {
    position: absolute;
    left: 50%;
    bottom: 12px;
    translate: -50% 0;
    padding: 3px 10px;
    border-radius: var(--radius-xs);
    background: var(--raised);
    border: 1px solid var(--line-strong);
    color: var(--ink);
    font: 500 11px/16px var(--font-ui);
    white-space: nowrap;
  }

  @media (max-width: 40rem) {
    .demo {
      padding: var(--space-2) var(--space-1);
    }
    .grip {
      display: none;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .play .frame {
      animation: drag var(--run) var(--ease-out) var(--runs);
    }
    .play .left-out {
      animation: take var(--run) var(--ease-out) var(--runs);
    }
    .play .bracket {
      animation: unmark var(--run) var(--ease-out) var(--runs);
    }
    .play .ws-a {
      animation: merge var(--run) var(--ease-out) var(--runs);
    }
    .play .merged {
      animation: tag var(--run) var(--ease-out) var(--runs);
    }
  }
  @keyframes drag {
    6%,
    18% {
      bottom: var(--left-out-edge);
    }
    38% {
      bottom: 0;
    }
  }
  @keyframes take {
    6%,
    20% {
      color: var(--warn-ink);
    }
    34% {
      color: var(--ink);
    }
  }
  @keyframes unmark {
    6%,
    20% {
      opacity: 1;
    }
    32% {
      opacity: 0;
    }
  }
  @keyframes merge {
    6%,
    50% {
      height: var(--ws-height);
      margin-top: 4px;
      margin-bottom: 6px;
      opacity: 1;
    }
    62% {
      height: 0;
      margin-top: 0;
      margin-bottom: 0;
      opacity: 0;
    }
  }
  @keyframes tag {
    6%,
    58% {
      opacity: 0;
      transform: translateY(4px);
    }
    68% {
      opacity: 1;
      transform: none;
    }
  }
</style>
