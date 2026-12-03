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
    margin-left: 0.25rem;
  }
  .icon {
    width: 1.25rem;
    height: 1.25rem;
    padding: 0;
    border: 1px solid #888;
    border-radius: 50%;
    background: white;
    font-size: 0.75rem;
    line-height: 1;
    cursor: help;
  }
  .popup {
    display: none;
    position: absolute;
    z-index: 10;
    top: 1.5rem;
    left: 0;
    width: min(32rem, 80vw);
    padding: 0.5rem;
    background: white;
    border: 1px solid #ccc;
    border-radius: 6px;
    box-shadow: 0 4px 16px rgb(0 0 0 / 0.15);
  }
  .help:hover .popup,
  .help:focus-within .popup {
    display: block;
  }
  img {
    display: block;
    width: 100%;
  }
  .caption {
    display: block;
    margin-top: 0.25rem;
    font-size: 0.85rem;
    color: #444;
  }
</style>
