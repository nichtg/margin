<script lang="ts" module>
  const LONGEST_WHOLE_END = 24;

  export function splitName(name: string): [string, string] {
    const words = name.split(' ');
    const lastTwo = words.slice(-2).join(' ');
    const lastWord = words.at(-1) ?? name;
    const tail = words.length > 2 && lastTwo.length <= 16 ? lastTwo : lastWord.length <= LONGEST_WHOLE_END ? lastWord : name;
    return [name.slice(0, name.length - tail.length).trimEnd(), tail];
  }
</script>

<script lang="ts">
  let { name }: { name: string } = $props();

  const parts = $derived(splitName(name).map((part) => part.replaceAll('-', '\u2011')));
</script>

<span class="mid" title={name}><span class="head">{parts[0]}</span><span class="tail">{parts[0] ? '\u00a0' : ''}{parts[1]}</span></span>

<style>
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
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
