<script lang="ts">
  import { workingSpace } from './marginNotes';

  let { shown }: { shown: boolean } = $props();
</script>

<div class="space-label" class:shown style:--top={workingSpace.top} style:--bottom={workingSpace.bottom} aria-hidden="true">
  <span class="arrow"></span>
  <p><strong>Space under every sub-part.</strong> Ready to print or write on.</p>
</div>

<style>
  .space-label {
    display: none;
  }

  @media (max-width: 52rem) {
    .space-label {
      --left-pt: 46;
      position: absolute;
      z-index: 3;
      left: calc(var(--left-pt) * var(--u));
      width: calc((var(--crop-width-pt) * var(--right-fade-from) - var(--left-pt)) * var(--u));
      top: calc(var(--top) * var(--u));
      height: calc((var(--bottom) - var(--top)) * var(--u));
      display: flex;
      align-items: center;
      gap: 4px;
      opacity: 0;
      transition: opacity var(--fast);
    }
    .space-label.shown {
      opacity: 1;
      transition: opacity var(--base) var(--after-blocks-settle);
    }
    .arrow {
      position: relative;
      flex: none;
      align-self: stretch;
      width: 13px;
      margin-block: 5px;
      background: linear-gradient(var(--warn), var(--warn)) center / 1.5px 100% no-repeat;
    }
    .arrow::before,
    .arrow::after {
      content: '';
      position: absolute;
      left: 2px;
      width: 8px;
      height: 8px;
      border: solid var(--warn);
      border-width: 1.5px 0 0 1.5px;
    }
    .arrow::before {
      top: 1px;
      rotate: 45deg;
    }
    .arrow::after {
      bottom: 1px;
      rotate: 225deg;
    }
    p {
      margin: 0;
      padding: 6px 8px;
      background: var(--paper);
      font: italic 400 15px/1.45 var(--font-display);
      color: var(--ink-2);
    }
    strong {
      display: block;
      font: italic 500 17px/1.3 var(--font-display);
      color: var(--ink);
    }
  }
</style>
