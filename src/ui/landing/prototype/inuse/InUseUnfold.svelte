<!--
  PROTOTYPE, throwaway. "Ready to write on", exploration "the page opens up": the source page as it
  came, Question 1 (a) packed against (b); when the section scrolls in, the page opens under (a),
  the Working Space rules itself line by line and a short answer writes itself in. A margin note on
  the hero's bracket says the space is yours to choose. Plays once (IntersectionObserver + Web
  Animations, no scroll-jacking); reduced motion shows the opened page straight away.
  Flat Desk Rule: line frames only, no shadows, no hover.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { paper, type PaperBlock } from '../../paper';
  import { reveal } from '../../reveal';

  const [PW] = paper.pageSize;
  const header = paper.blocks[0];
  const q1 = paper.blocks[1];
  // Everything after Question 1 (a), each pushed down one more gap than the one above as the page opens.
  const after = paper.blocks.slice(2, 5);

  const GAP = 214; // points the page opens by under (a)
  const WS_TOP = q1.source.bottom + 6;
  const WS_BOTTOM = q1.source.bottom + GAP - 4;
  const WS_MID = (WS_TOP + WS_BOTTOM) / 2;
  const RULE = 22; // pitch of the drawn rules, in points
  const rules = Array.from({ length: Math.floor((WS_BOTTOM - WS_TOP - 8) / RULE) }, (_, i) => WS_TOP + RULE * (i + 1));
  const hand = [
    { text: 'f(x+h) − f(x) = 2xh − 3h + h²', ms: 1100 },
    { text: 'so  f′(x) = 2x − 3', ms: 700 },
  ];
  const SHOWN = after[0].source.bottom + GAP + 64; // window height: to just past (b), opened

  let stage: HTMLElement;
  let primed = $state(false);

  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver !== 'function') return;
    primed = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        play();
      },
      { threshold: 0.35, rootMargin: '0px 0px -10% 0px' },
    );
    io.observe(stage);
    return () => io.disconnect();
  });

  function play() {
    const pt = (stage.querySelector('.sheet') as HTMLElement).getBoundingClientRect().width / PW;
    const opening = 'cubic-bezier(0.6, 0, 0.2, 1)';
    const out = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const T0 = 300;
    const PUSH = 1000;
    const each = (sel: string, fn: (el: HTMLElement, i: number) => [Keyframe[], KeyframeAnimationOptions]) =>
      stage.querySelectorAll<HTMLElement>(sel).forEach((el, i) => {
        const [frames, o] = fn(el, i);
        el.animate(frames, { fill: 'backwards', ...o });
      });

    // 1. The page opens; the bracket grows with the gap, from the top of the space.
    each('.after', (_, i) => [[{ transform: `translateY(${-(i + 1) * GAP * pt}px)` }, { transform: 'none' }], { duration: PUSH, delay: T0, easing: opening }]);
    each('.bracket', () => [[{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: PUSH, delay: T0, easing: opening }]);
    // 2. The rules draw in, one after another.
    each('.rule', (_, i) => [[{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 420, delay: T0 + 650 + i * 70, easing: out }]);
    // 3. The leader runs out to the note, and the note settles in.
    each('.leader', () => [[{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 420, delay: T0 + 900, easing: out }]);
    each('.note', () => [[{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: T0 + 1150, easing: out }]);
    // 4. The answer writes itself in, left to right, a line at a time.
    let at = T0 + 1350;
    each('.hand', (_, i) => {
      const start = at;
      at += hand[i].ms + 220;
      return [
        [{ clipPath: 'inset(-30% 100% -30% 0)' }, { clipPath: 'inset(-30% 0 -30% 0)' }],
        { duration: hand[i].ms, delay: start, easing: 'cubic-bezier(0.35, 0.1, 0.55, 1)' },
      ];
    });
    primed = false;
  }
</script>

{#snippet lines(block: PaperBlock)}
  {#each block.lines as l, j (j)}
    <span class="txt" class:bold={l.bold} style:--x={l.x} style:--y={l.top} style:--size={l.size}>{l.text}</span>
  {/each}
{/snippet}

<div class="split">
  <div class="head">
    <h2 id="in-use-title" use:reveal>Room to work it out</h2>
    <p class="line" use:reveal={1}>Ready for the printer, or for your tablet and pen.</p>
  </div>

  <div class="stage" class:primed bind:this={stage} style:--PW={PW} style:--H={SHOWN} style:--gap={GAP}>
    <div class="page" aria-hidden="true">
      <div class="crop">
        <div class="sheet">
          <div class="block" style:--top={header.source.top}>{@render lines(header)}</div>
          <div class="block" style:--top={q1.source.top}>{@render lines(q1)}</div>
          {#each after as block, i (i)}
            <div class="block after" style:--top={block.source.top + (i + 1) * GAP} style:--n={i + 1}>{@render lines(block)}</div>
          {/each}
          {#each rules as y, i (i)}
            <span class="rule" style:--y={y}></span>
          {/each}
          {#each hand as h, i (i)}
            <span class="hand" style:--y={rules[i]}>{h.text}</span>
          {/each}
        </div>
      </div>
      <span class="bracket" style:--top={WS_TOP} style:--bottom={WS_BOTTOM}></span>
      <span class="leader" style:--y={WS_MID}></span>
    </div>

    <p class="note" style:--y={WS_MID}>
      <strong>As much room as you like.</strong>
      <span>¼ page to a page of its own,</span>
      <span>blank, lined or grid.</span>
    </p>
  </div>
</div>

<style>
  /* VariantFinal's two-column split and h2, copied (its styles are scoped). */
  .split {
    display: grid;
    grid-template-columns: 17rem minmax(0, 1fr);
    gap: 32px 48px;
    align-items: start;
  }
  h2 {
    margin: 0;
    padding-top: 12px;
    font: 500 30px/1.2 var(--font-display);
    letter-spacing: -0.01em;
  }
  .line {
    margin: 14px 0 0;
    max-width: 15rem;
    font-size: 15px;
    line-height: 1.6;
    color: var(--muted);
  }

  /* The page on the left, the margin note to its right. The page is drawn in PDF points: 1pt = --pt. */
  .stage {
    --pw: min(100%, 540px);
    --gutter: 56px;
    display: grid;
    grid-template-columns: var(--pw) minmax(0, 1fr);
    column-gap: var(--gutter);
    padding-top: 4px;
    container-type: inline-size;
  }
  .page {
    --pt: calc(100cqw / var(--PW));
    position: relative;
    container-type: inline-size;
  }
  .crop {
    height: calc(var(--H) * var(--pt));
    overflow: hidden;
    border-radius: 3px;
    outline: 1px solid var(--line-strong);
    outline-offset: -1px;
    background: var(--paper);
    mask-image: linear-gradient(to bottom, #000 76%, transparent);
  }
  .sheet {
    position: relative;
    width: calc(var(--PW) * var(--pt));
    height: 100%;
    color: var(--ink);
    font-family: var(--font-display);
  }
  .block {
    position: absolute;
    left: 0;
    right: 0;
    top: calc(var(--top) * var(--pt));
  }
  .txt {
    position: absolute;
    left: calc(var(--x) * var(--pt));
    top: calc(var(--y) * var(--pt));
    font-size: calc(var(--size) * var(--pt));
    line-height: 1;
    white-space: nowrap;
  }
  .bold {
    font-weight: 700;
  }
  .rule {
    position: absolute;
    left: calc(56 * var(--pt));
    right: calc(56 * var(--pt));
    top: calc(var(--y) * var(--pt));
    border-top: 1px solid var(--ruled-line);
    transform-origin: left;
  }
  .hand {
    position: absolute;
    left: calc(84 * var(--pt));
    top: calc((var(--y) - 15) * var(--pt));
    font: italic 400 calc(17.5 * var(--pt)) / 1 var(--font-display);
    color: var(--ink-2);
    white-space: nowrap;
  }

  /* The hero's footnote grammar: an ochre bracket down the space, a dashed Graphite leader to the note. */
  .bracket {
    position: absolute;
    left: calc((var(--PW) - 32) * var(--pt));
    width: 6px;
    top: calc(var(--top) * var(--pt));
    height: calc((var(--bottom) - var(--top)) * var(--pt));
    box-sizing: border-box;
    border: 1.5px solid color-mix(in srgb, var(--warn) 55%, transparent);
    border-left: 0;
    transform-origin: top;
  }
  .leader {
    position: absolute;
    left: calc((var(--PW) - 26) * var(--pt));
    right: calc(var(--gutter) * -1 + 10px);
    top: calc(var(--y) * var(--pt));
    border-top: 1px dashed color-mix(in srgb, var(--control) 80%, transparent);
    transform-origin: left;
  }
  .note {
    margin: 0;
    /* the title's first line sits on the leader */
    padding-top: calc(var(--y) * min(100cqw, 540px) / var(--PW) - 12px);
    font: italic 400 15px/1.5 var(--font-display);
    color: var(--ink-2);
  }
  .note strong {
    display: block;
    margin-bottom: 4px;
    font: italic 500 18px/1.3 var(--font-display);
    color: var(--ink);
  }
  .note span {
    display: block;
  }

  /* Before the sequence plays: the source page, packed, nothing drawn yet. play() takes over from
     these with animations that fill backwards from the same first keyframes. */
  .primed .after {
    transform: translateY(calc(var(--n) * var(--gap) * var(--pt) * -1));
  }
  .primed .rule,
  .primed .leader {
    transform: scaleX(0);
  }
  .primed .bracket {
    transform: scaleY(0);
  }
  .primed .hand {
    clip-path: inset(-30% 100% -30% 0);
  }
  .primed .note {
    opacity: 0;
  }

  /* VariantFinal's .split drops to one column here; the note goes under the page, on its own bracket. */
  @media (max-width: 52rem) {
    .split {
      grid-template-columns: 1fr;
    }
    h2 {
      padding-top: 0;
    }
    .line {
      max-width: none;
      margin-top: 8px;
    }
    .stage {
      --pw: 100%;
      grid-template-columns: 1fr;
      row-gap: 20px;
    }
    .leader {
      display: none;
    }
    .note {
      padding: 2px 0 2px 16px;
      border-left: 1.5px solid color-mix(in srgb, var(--warn) 55%, transparent);
    }
  }
  /* Phones: crop the page to its left 380pt, like the hero, so the type stays readable. */
  @media (max-width: 40rem) {
    .page {
      --pt: calc(100cqw / 380);
    }
    .crop {
      mask-image: linear-gradient(to right, #000 90%, transparent), linear-gradient(to bottom, #000 76%, transparent);
      mask-composite: intersect;
    }
    .bracket {
      left: calc(332 * var(--pt));
    }
    h2 {
      font-size: 26px;
    }
  }
</style>
