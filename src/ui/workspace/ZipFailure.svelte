<script lang="ts">
  import Icon from '../Icon.svelte';

  interface Props {
    // How many worksheets the ZIP was to hold.
    worksheets: number;
    onretry: () => void;
    onseparately: () => void;
    ondismiss: () => void;
  }

  let { worksheets, onretry, onseparately, ondismiss }: Props = $props();
</script>

<!-- Docked in the flow above the status bar, so it covers nothing. -->
<div class="zipbar" role="alert">
  <span class="icon"><Icon name="alert" size={18} /></span>
  <div class="text">
    <p class="title">Couldn’t make the ZIP file</p>
    <p>Your {worksheets} worksheets are fine. Try again, or download them as separate files.</p>
  </div>
  <div class="actions">
    <button type="button" class="btn small" onclick={onretry}><Icon name="refresh" size={16} />Try again</button>
    <button type="button" class="second" onclick={onseparately}><Icon name="download" size={16} />Download separately</button>
  </div>
  <button type="button" class="close" aria-label="Dismiss" onclick={ondismiss}><Icon name="x" size={18} /></button>
</div>

<style>
  .zipbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px var(--space-2);
    margin: 0 var(--space-2) var(--space-2);
    padding: 12px 12px 12px var(--space-2);
    background: var(--raised);
    border: 1px solid var(--line);
    border-left: 3px solid var(--danger);
    border-radius: var(--radius);
    box-shadow: var(--e2);
    font-size: 14px;
  }
  .icon {
    display: grid;
    color: var(--danger);
  }
  .text {
    flex: 1 1 16rem;
    min-width: 0;
  }
  .text p {
    margin: 0;
    color: var(--muted);
  }
  .text .title {
    color: var(--ink);
    font-weight: 600;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }
  .second {
    height: 36px;
    padding: 0 14px;
    font-size: 14px;
  }
  .close {
    width: 36px;
    min-height: 36px;
    padding: 0;
    display: grid;
    place-items: center;
    border: 0;
    background: transparent;
    box-shadow: none;
  }
</style>
