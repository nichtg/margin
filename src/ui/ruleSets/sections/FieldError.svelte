<script lang="ts">
  let { message }: { message: string | undefined } = $props();
</script>

{#if message}
  <p class="field-error" role="alert">{message}</p>
{/if}

<style>
  .field-error {
    margin: var(--space-half) 0 0;
    color: var(--danger);
    font-size: 14px;
  }
</style>
