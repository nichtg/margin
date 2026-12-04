<script lang="ts">
  import type { BatchSource } from '../../batch';
  import PdfPages from './PdfPages.svelte';

  let { source }: { source: BatchSource } = $props();

  // Read once per source; a new source remounts this component.
  // svelte-ignore state_referenced_locally
  const bytes = source.arrayBuffer().then((buffer) => new Uint8Array(buffer));
</script>

{#await bytes then pdf}
  <PdfPages {pdf} name={source.name} kind="source" />
{/await}
