<script lang="ts">
  import Icon from './Icon.svelte';

  // The privacy promise where files are handed over; true only while PDFs are processed in the browser.
</script>

<p class="privacy"><Icon name="lock" size={14} />Your PDFs are never sent to us.</p>

<style>
  .privacy {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    margin: 0;
    color: var(--muted);
    font-size: 14px;
  }
  .privacy :global(.icon) {
    color: var(--ok);
  }
</style>
