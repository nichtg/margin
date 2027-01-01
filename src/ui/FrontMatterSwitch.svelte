<script lang="ts">
  import { Switch } from 'bits-ui';

  interface Props {
    checked: boolean;
    onchange: (checked: boolean) => void;
  }

  let { checked, onchange }: Props = $props();

  const uid = $props.id();
</script>

<div class="cover">
  <Switch.Root class="row" aria-labelledby="{uid}-front" aria-describedby="{uid}-front-help" {checked} onCheckedChange={onchange}>
    <span class="rtext">
      <span id="{uid}-front">Keep the cover page</span>
      <span class="f-help" id="{uid}-front-help">Cover and instructions stay at the start</span>
    </span>
    <span class="f-switch" class:on={checked} aria-hidden="true"></span>
  </Switch.Root>
</div>

<style>
  .cover :global(.row) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: calc(100% + 2 * var(--space-1));
    min-height: 44px;
    height: auto;
    margin: calc(-1 * var(--space-half)) calc(-1 * var(--space-1));
    padding: var(--space-half) var(--space-1);
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--ink);
    font: 14px/20px var(--font-ui);
    text-align: left;
    box-shadow: none;
    cursor: pointer;
  }
  .rtext {
    display: flex;
    flex-direction: column;
  }
  @media (hover: hover) {
    .cover :global(.row:hover:not(:disabled)) {
      background: var(--sunken);
      box-shadow: none;
      transform: none;
    }
  }
</style>
