<script lang="ts">
  import Icon from '../Icon.svelte';
  import { paper, type PaperBlock } from './paper';

  // A looping picture of the editor on the synthetic paper: the end of question 1 is dragged down
  // to take in its last lines, then sub-parts (a) and (b) merge. It plays only while on screen.
  const [partA, partB, next] = paper.blocks.filter((b) => /^Question [12]\b/.test(b.label ?? ''));
  // The paper's left margin, cropped away so the text reads larger.
  const CROPPED_MARGIN = 40;
  const WIDTH = 330;
  // Margin's wrong end for question 1 sits just above the second line of (b); the lines below it are stray.
  const strayTop = partB.lines.find((l) => l.top > partB.lines[0].top + 1)!.top;
  const cut = partB.source.bottom - partB.source.top - strayTop + 3;

  let visible = $state(false);
  function watch(node: HTMLElement) {
    if (typeof IntersectionObserver !== 'function') return;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.3 });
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

<div class="demo" class:play={visible} use:watch aria-hidden="true">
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
  /* One 9s loop: drag the end (10–32%), merge the sub-parts (46–58%), hold, then ease back (88–100%). */
  .demo {
    --loop: 9s;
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
    border-radius: 4px;
    box-shadow:
      var(--e2),
      0 0 0 1px var(--shadow-tint);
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
    border-radius: 4px;
  }
  /* The last lines of (b) belong to question 1 but sit outside it until the end is dragged down. */
  .stray {
    color: var(--muted);
  }
  .frame {
    position: absolute;
    inset: 0 0 calc(var(--cut) * var(--pt));
    border-radius: 6px;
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
    font: 500 10px/14px var(--font-ui);
    white-space: nowrap;
    box-shadow: var(--e1);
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
    opacity: 0;
    box-shadow: var(--e1);
  }

  .play .frame {
    animation: drag var(--loop) var(--ease-out) infinite;
  }
  .play .stray {
    animation: take var(--loop) var(--ease-out) infinite;
  }
  .play .ws-a {
    animation: merge var(--loop) var(--ease-out) infinite;
  }
  .play .merged {
    animation: tag var(--loop) var(--ease-out) infinite;
  }
  @keyframes drag {
    0%,
    10% {
      bottom: calc(var(--cut) * var(--pt));
    }
    32%,
    88% {
      bottom: 0;
    }
    100% {
      bottom: calc(var(--cut) * var(--pt));
    }
  }
  @keyframes take {
    0%,
    14% {
      color: var(--muted);
    }
    30%,
    88% {
      color: var(--ink);
    }
    100% {
      color: var(--muted);
    }
  }
  @keyframes merge {
    0%,
    46% {
      height: 26px;
      margin-top: 4px;
      margin-bottom: 6px;
      opacity: 1;
    }
    58%,
    88% {
      height: 0;
      margin-top: 0;
      margin-bottom: 0;
      opacity: 0;
    }
    100% {
      height: 26px;
      margin-top: 4px;
      margin-bottom: 6px;
      opacity: 1;
    }
  }
  @keyframes tag {
    0%,
    52% {
      opacity: 0;
      transform: translateY(4px);
    }
    60%,
    86% {
      opacity: 1;
      transform: none;
    }
    94%,
    100% {
      opacity: 0;
    }
  }

  /* Reduced motion: no loop, just the edited state. */
  @media (prefers-reduced-motion: reduce) {
    .demo .frame {
      bottom: 0;
      animation: none;
    }
    .demo .stray {
      color: var(--ink);
      animation: none;
    }
    .demo .ws-a {
      display: none;
    }
    .demo .merged {
      opacity: 1;
      animation: none;
    }
    .cursor {
      display: none;
    }
  }
</style>
