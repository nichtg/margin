<script lang="ts">
  // PROTOTYPE, throwaway: a file name that truncates in the middle, so "… Sem 1.pdf" stays readable.
  import { splitName } from './tooltip';

  let { name }: { name: string } = $props();
  // Non-breaking hyphens keep "AY23-24" whole when a name wraps.
  const parts = $derived(splitName(name).map((t) => t.replaceAll('-', '‑')));
</script>

<span class="mid" title={name}><span class="mh">{parts[0]}</span><span class="mt">{parts[0] ? '\u00a0' : ''}{parts[1]}</span></span>
