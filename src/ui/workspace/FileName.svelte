<script lang="ts" module>
  // Splits a file name so its end, which tells similar papers apart, never truncates.
  export function splitName(name: string): [string, string] {
    const words = name.split(' ');
    const lastTwo = words.slice(-2).join(' ');
    const tail = words.length > 2 && lastTwo.length <= 16 ? lastTwo : (words.at(-1) ?? name);
    return [name.slice(0, name.length - tail.length).trimEnd(), tail];
  }
</script>

<script lang="ts">
  let { name }: { name: string } = $props();

  // Non-breaking hyphens keep "AY23-24" whole.
  const parts = $derived(splitName(name).map((part) => part.replaceAll('-', '\u2011')));
</script>

<span class="mid" title={name}><span class="head">{parts[0]}</span><span class="tail">{parts[0] ? '\u00a0' : ''}{parts[1]}</span></span>

<style>
  /* The head shrinks with an ellipsis; the tail stays whole. */
  .mid {
    display: flex;
    min-width: 0;
    white-space: nowrap;
  }
  .head {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tail {
    flex: none;
  }
</style>
