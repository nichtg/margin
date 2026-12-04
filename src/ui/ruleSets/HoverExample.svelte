<script lang="ts">
  import type { LabelExample } from './labelExamples';

  let { example }: { example: LabelExample } = $props();
</script>

<!-- Shows a mock-up while hovered or focused (keyboard users tab to the "?"). -->
<span class="help">
  <button type="button" class="icon" aria-label="Show example">?</button>
  <span class="popup" role="tooltip">
    <img src={example.src} alt={example.caption} />
    <span class="caption">{example.caption}</span>
  </span>
</span>

<style>
  .help {
    position: relative;
    display: inline-block;
    margin-left: var(--space-half);
  }
  .icon {
    width: 24px;
    height: 24px;
    min-height: 24px;
    padding: 0;
    border-color: var(--control);
    border-radius: 50%;
    font-size: 12px;
    line-height: 1;
    box-shadow: none;
    cursor: help;
  }
  .popup {
    display: none;
    position: absolute;
    z-index: 10;
    top: 28px;
    left: 0;
    width: min(32rem, 80vw);
    padding: var(--space-1);
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    box-shadow: var(--e3);
  }
  .help:focus-within .popup {
    display: block;
  }
  @media (hover: hover) {
    .help:hover .popup {
      display: block;
    }
  }
  img {
    display: block;
    width: 100%;
  }
  .caption {
    display: block;
    margin-top: var(--space-half);
    font-size: 13px;
    color: var(--muted);
  }
</style>
