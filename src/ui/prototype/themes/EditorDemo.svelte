<script lang="ts">
  // PROTOTYPE, throwaway: a looping mock of the Editor. A cursor drags where Question 1 ends, then two Sub-parts merge.
  // The loop runs only while the demo is on screen; with reduced motion it shows the end state, still.
  import Icon from './Icon.svelte';

  let visible = $state(false);
  function watch(node: HTMLElement) {
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.3 });
    io.observe(node);
    return { destroy: () => io.disconnect() };
  }
</script>

<div class="demo" class:play={visible} use:watch aria-hidden="true">
  <div class="page">
    <div class="q1">
      <div class="qlabel">Question 1</div>
      <div class="txt" style:width="92%"></div>
      <div class="txt" style:width="78%"></div>
      <div class="part"><span>(a)</span><div class="txt" style:width="58%"></div></div>
      <div class="ws ws-a"></div>
      <div class="part"><span>(b)</span><div class="txt" style:width="52%"></div></div>
      <div class="ws"></div>
      <div class="txt stray" style:width="64%"></div>
      <div class="txt stray" style:width="40%"></div>
      <div class="frame">
        <div class="handle">
          <span class="grip">End of question 1</span>
          <span class="cursor"><Icon name="pointer" size={18} /></span>
        </div>
      </div>
    </div>
    <div class="q2">
      <div class="qlabel">Question 2</div>
      <div class="txt" style:width="86%"></div>
      <div class="txt" style:width="70%"></div>
    </div>
    <span class="merged">(a) and (b) merged</span>
  </div>
</div>

<style>
  /* One 9s loop: drag the boundary (10–32%), merge the Sub-parts (46–58%), hold, then ease back (88–100%). */
  .demo {
    --loop: 9s;
    display: grid;
    place-items: center;
    padding: 32px;
    background: var(--sunken);
    border-radius: var(--radius);
    box-shadow: inset 0 1px 3px rgb(60 45 20 / 0.08);
  }
  .page {
    position: relative;
    width: min(320px, 100%);
    padding: 28px 28px 48px;
    box-sizing: border-box;
    background: var(--paper);
    border-radius: 4px;
    box-shadow: var(--e2), 0 0 0 1px rgb(60 45 20 / 0.06);
    font: 700 10px/1.2 Georgia, serif;
    color: #2a2620;
  }
  .q1 {
    position: relative;
    margin: 0 -8px;
    padding: 6px 8px 8px;
  }
  .qlabel {
    margin-bottom: 4px;
  }
  .q2 {
    margin-top: 16px;
  }
  .txt {
    height: 5px;
    margin: 5px 0;
    background: #d6d0c4;
    border-radius: 3px;
  }
  .part {
    display: flex;
    gap: 6px;
    align-items: center;
    margin: 4px 0 4px 10px;
    font-weight: 400;
  }
  .part .txt {
    flex: none;
    margin: 0;
  }
  .ws {
    height: 26px;
    margin: 4px 0 6px;
    background: var(--ws-pattern);
    border: 1px dashed color-mix(in srgb, var(--accent) 40%, transparent);
    border-radius: 4px;
  }
  /* The stray lines belong to Question 1 but start outside it; dragging the boundary takes them in. */
  .stray {
    opacity: 0.45;
  }
  .frame {
    position: absolute;
    inset: 0 0 26px;
    border-radius: 6px;
    outline: 1.5px solid var(--accent);
    background: color-mix(in srgb, var(--highlight) 28%, transparent);
    z-index: 0;
  }
  .q1 > :not(.frame) {
    position: relative;
    z-index: 1;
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
    top: -11px;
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
    right: 40px;
    top: 2px;
    color: var(--ink);
    filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.2));
  }
  .cursor :global(svg) {
    fill: var(--paper);
  }
  .merged {
    position: absolute;
    left: 50%;
    bottom: 10px;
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
      bottom: 26px;
    }
    32%,
    88% {
      bottom: 0;
    }
    100% {
      bottom: 26px;
    }
  }
  @keyframes take {
    0%,
    14% {
      opacity: 0.45;
    }
    30%,
    88% {
      opacity: 1;
    }
    100% {
      opacity: 0.45;
    }
  }
  @keyframes merge {
    0%,
    46% {
      height: 26px;
      margin: 4px 0 6px;
      opacity: 1;
    }
    58%,
    88% {
      height: 0;
      margin: 0;
      opacity: 0;
    }
    100% {
      height: 26px;
      margin: 4px 0 6px;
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

  /* Reduced motion: no loop, show the edited state. */
  @media (prefers-reduced-motion: reduce) {
    .demo .frame {
      bottom: 0;
      animation: none;
    }
    .demo .stray {
      opacity: 1;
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
