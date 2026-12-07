<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { BatchSource } from '../../batch';
  import PdfPages from './PdfPages.svelte';

  interface Props {
    source: BatchSource;
    zoom?: number;
    overlay?: Snippet<[page: number, heights: number[]]>;
    onpages?: (count: number) => void;
  }

  let { source, zoom, overlay, onpages }: Props = $props();

  // Read once per source; a new source remounts this component.
  // svelte-ignore state_referenced_locally
  const bytes = source.arrayBuffer().then((buffer) => new Uint8Array(buffer));
</script>

{#await bytes then pdf}
  <PdfPages {pdf} name={source.name} kind="source" {zoom} {overlay} {onpages} />
{/await}
