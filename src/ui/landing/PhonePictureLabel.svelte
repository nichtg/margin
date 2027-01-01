<script lang="ts">
  import { workingSpace } from './marginNotes';
  import type { PaperMode } from './paper';
  import { phoneHeroVariant } from './phoneHeroPrototype';

  let { mode }: { mode: PaperMode } = $props();
</script>

<div
  class="picture-label {$phoneHeroVariant}"
  class:shown={mode === 'worksheet'}
  style:--top={workingSpace.top}
  style:--bottom={workingSpace.bottom}
  aria-hidden="true"
>
  {#if $phoneHeroVariant === 'A'}
    <p>Space under every sub-part,<br />ready to print or write on.</p>
  {:else if $phoneHeroVariant === 'B'}
    <p>Space under every sub-part</p>
  {:else}
    <span class="measure"></span>
    <p><strong>Space under every sub-part.</strong> Ready to print or write on.</p>
  {/if}
</div>

<style>
  .picture-label {
    display: none;
  }
  @media (max-width: 52rem) {
    .picture-label {
      --inset: 36;
      position: absolute;
      z-index: 3;
      display: block;
      box-sizing: border-box;
      left: calc(var(--inset) * var(--u));
      right: calc(var(--inset) * var(--u));
      top: calc((var(--top) - 4) * var(--u) + 4px);
      height: calc((var(--bottom) - var(--top) + 8) * var(--u) - 8px);
      opacity: 0;
      transition: opacity var(--fast);
      color: var(--ink);
    }
    .picture-label.shown {
      opacity: 1;
      transition: opacity var(--base) var(--after-blocks-settle);
    }
    p {
      margin: 0;
    }

    .A p {
      display: inline-block;
      padding: 21px 0 0 calc(20 * var(--u));
      font: italic 500 18px/28px var(--font-display);
      white-space: nowrap;
    }

    .B {
      background: color-mix(in srgb, var(--accent-soft) 42%, transparent);
      border: 1.5px solid color-mix(in srgb, var(--warn) 55%, transparent);
      border-radius: var(--radius-xs);
    }
    .B p {
      display: inline-block;
      padding: 9px 14px 10px;
      border: solid color-mix(in srgb, var(--warn) 55%, transparent);
      border-width: 0 1.5px 1.5px 0;
      border-radius: var(--radius-xs) 0;
      background: var(--accent-soft);
      font: italic 500 17px/1.2 var(--font-display);
      white-space: nowrap;
    }

    .C {
      display: flex;
      align-items: center;
      gap: 4px;
      padding-left: calc(10 * var(--u));
    }
    .measure {
      position: relative;
      align-self: stretch;
      width: 13px;
      margin-block: 5px;
      background: linear-gradient(var(--warn), var(--warn)) center / 1.5px 100% no-repeat;
    }
    .measure::before,
    .measure::after {
      content: '';
      position: absolute;
      left: 2px;
      width: 8px;
      height: 8px;
      border: solid var(--warn);
      border-width: 1.5px 0 0 1.5px;
      rotate: 45deg;
      top: 1px;
    }
    .measure::after {
      top: auto;
      bottom: 1px;
      rotate: 225deg;
    }
    .C p {
      max-width: 214px;
      padding: 6px 8px;
      background: var(--paper);
      font: italic 400 15px/1.45 var(--font-display);
      color: var(--ink-2);
    }
    .C strong {
      display: block;
      font: italic 500 17px/1.3 var(--font-display);
      color: var(--ink);
    }
  }
</style>
