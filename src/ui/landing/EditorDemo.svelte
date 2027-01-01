<script lang="ts">
  import Icon from '../Icon.svelte';
  import { STARTING_FRACTION } from './editorDemo';
  import { paper, type PaperBlock } from './paper';

  const [partA, partB, next] = paper.blocks.filter((b) => /^Question [12]\b/.test(b.label ?? ''));
  const CROPPED_MARGIN = 40;
  const WIDTH = 330;
  const strayTop = partB.lines.find((l) => l.top > partB.lines[0].top + 1)!.top;
  const cut = partB.source.bottom - partB.source.top - strayTop + 3;

  let playing = $state(false);
  function watch(node: HTMLElement) {
    if (typeof IntersectionObserver !== 'function') return;
    const io = new IntersectionObserver(
      ([entry]) => (playing = entry.isIntersecting && (playing || entry.intersectionRatio >= STARTING_FRACTION)),
      { threshold: [0, STARTING_FRACTION] },
    );
    io.observe(node);
    return { destroy: () => io.disconnect() };
  }
</script>

{#snippet block(b: PaperBlock, strayFrom = Infinity)}
  <div class="block" style:--tall={b.source.bottom - b.source.top}>
    {#each b.lines as line, j (j)}
      <span
        class="line"
        class:bold={line.bold}
        class:stray={line.top >= strayFrom}
        style:--x={line.x - CROPPED_MARGIN}
        style:--y={line.top}
        style:--size={line.size}>{line.text}</span
      >
    {/each}
  </div>
{/snippet}

<div class="demo" class:play={playing} use:watch aria-hidden="true">
  <div class="page" style:--w={WIDTH}>
    <div class="q1">
      {@render block(partA)}
      <div class="ws ws-a"></div>
      {@render block(partB, strayTop)}
      <div class="frame" style:--cut={cut}>
        <div class="handle">
          <span class="grip">End of question 1</span>
          <span class="cursor"><Icon name="pointer" size={18} /></span>
        </div>
      </div>
    </div>
    <div class="ws"></div>
    <div class="q2">{@render block(next)}</div>
    <span class="merged">(a) and (b) merged</span>
  </div>
</div>

<style>
  .demo {
    --run: 9s;
    --runs: 2;
    display: grid;
    place-items: center;
    padding: var(--space-4) var(--space-3);
    background: var(--sunken);
    border-radius: var(--radius);
    box-shadow: var(--inset);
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
    font-family: var(--font-display);
  }
  .q1,
  .q2,
  .page > .ws,
  .merged {
    --pt: calc(100cqw / var(--w));
  }
  .q1 {
    position: relative;
    margin: 0 8px;
    padding: 4px 0;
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
  .ws {
    height: 26px;
    margin: 4px calc(16 * var(--pt)) 6px;
    background: var(--ws-pattern);
    border: 1px dashed color-mix(in srgb, var(--accent) 40%, transparent);
    border-radius: 3px;
  }
  .frame {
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
    padding: 3px 8px;
    border-radius: 999px;
    background: var(--accent);
    color: var(--accent-ink);
    font: 500 11px/14px var(--font-ui);
    white-space: nowrap;
  }
  .cursor {
    position: absolute;
    right: 56px;
    top: -9px;
    color: var(--ink);
    filter: drop-shadow(0 1px 1px var(--shadow-tint));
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
    border-radius: 999px;
    background: var(--raised);
    border: 1px solid var(--line-strong);
    color: var(--ink);
    font: 500 11px/16px var(--font-ui);
    white-space: nowrap;
  }

  .ws-a {
    height: 0;
    margin-block: 0;
    opacity: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    .play .frame {
      animation: drag var(--run) var(--ease-out) var(--runs);
    }
    .play .stray {
      animation: take var(--run) var(--ease-out) var(--runs);
    }
    .play .ws-a {
      animation: merge var(--run) var(--ease-out) var(--runs);
    }
    .play .merged {
      animation: tag var(--run) var(--ease-out) var(--runs);
    }
  }
  @keyframes drag {
    8%,
    16% {
      bottom: calc(var(--cut) * var(--pt));
    }
    38% {
      bottom: 0;
    }
  }
  @keyframes take {
    0%,
    20% {
      color: var(--muted);
    }
    36% {
      color: var(--ink);
    }
  }
  @keyframes merge {
    8%,
    52% {
      height: 26px;
      margin-top: 4px;
      margin-bottom: 6px;
      opacity: 1;
    }
    64% {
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
    66% {
      opacity: 1;
      transform: none;
    }
  }

  @media (max-width: 40rem) {
    .demo {
      margin-inline: -8px;
      padding-inline: 4px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .cursor {
      display: none;
    }
  }
</style>
