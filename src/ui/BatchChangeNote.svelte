<script lang="ts">
  interface Props {
    setting: string;
    onreset: () => void;
  }

  let { setting, onreset }: Props = $props();
</script>

<p class="f-help changed">
  Changed for this batch <span class="sep">·</span> <button type="button" class="reset" aria-label="Reset {setting} to the rule set’s value" onclick={onreset}
    >Reset</button
  >
</p>

<style>
  .sep {
    margin: 0 2px;
  }
  .reset {
    display: inline;
    min-height: 0;
    height: auto;
    padding: 0;
    border: 0;
    background: none;
    box-shadow: none;
    color: var(--ink);
    font: 500 12px/17px var(--font-ui);
    text-decoration: underline;
    text-decoration-color: var(--control);
    text-underline-offset: 2px;
  }
  .reset:active {
    background: none;
    box-shadow: none;
    transform: none;
  }
  @media (hover: hover) {
    .reset:hover:not(:disabled) {
      border: 0;
      background: none;
      box-shadow: none;
      transform: none;
      text-decoration-color: currentColor;
    }
  }
</style>
