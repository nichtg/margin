<script lang="ts">
  let { message }: { message: string | undefined } = $props();
</script>

{#if message}
  <p class="field-error" role="alert">{message}</p>
{/if}

<style>
  .field-error {
    display: flex;
    gap: 6px;
    align-items: baseline;
    margin: 6px 0 0;
    color: var(--danger);
    font: 600 12px/1.42 var(--font-ui);
  }
  .field-error::before {
    content: '';
    flex: none;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--danger);
    transform: translateY(-1px);
  }
</style>
