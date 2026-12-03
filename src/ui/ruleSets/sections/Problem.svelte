<script lang="ts">
  let { message }: { message: string | undefined } = $props();
</script>

{#if message}
  <p class="problem" role="alert">{message}</p>
{/if}

<style>
  .problem {
    margin: 0.25rem 0 0;
    color: #b00020;
    font-size: 0.9rem;
  }
</style>
