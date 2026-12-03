<script lang="ts" module>
  // PROTOTYPE, throwaway: a small set of inline stroke icons, drawn on a 24px grid.
  export type IconName =
    | 'space'
    | 'device'
    | 'stack'
    | 'tune'
    | 'lock'
    | 'arrow-right'
    | 'pointer'
    | 'move-v'
    | 'scissors'
    | 'minus'
    | 'plus'
    | 'download'
    | 'chevron-down'
    | 'alert'
    | 'file-plus';
</script>

<script lang="ts">
  let { name, size = 20 }: { name: IconName; size?: number } = $props();
</script>

<svg
  class="icon"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.75"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  focusable="false"
>
  {#if name === 'space'}
    <rect x="5" y="3" width="14" height="18" rx="2" />
    <path d="M8.5 7h7M8.5 10h4.5" />
    <rect x="8.5" y="13" width="7" height="4.5" rx="1" stroke-dasharray="1.5 1.5" />
  {:else if name === 'device'}
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M2 20h20" />
    <rect x="9.5" y="9.5" width="5" height="3.5" rx="0.75" />
    <path d="M10.5 9.5V8.25a1.5 1.5 0 0 1 3 0V9.5" />
  {:else if name === 'stack'}
    <path d="M12 3 3 7.5l9 4.5 9-4.5z" />
    <path d="m3 12 9 4.5 9-4.5" />
    <path d="m3 16.5 9 4.5 9-4.5" />
  {:else if name === 'tune'}
    <path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
    <circle cx="15" cy="6" r="2" />
    <circle cx="9" cy="12" r="2" />
    <circle cx="17" cy="18" r="2" />
  {:else if name === 'lock'}
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  {:else if name === 'arrow-right'}
    <path d="M5 12h14M13 6l6 6-6 6" />
  {:else if name === 'pointer'}
    <path d="M5 3.5 19 10l-6.25 2.25L10.5 18.5z" />
  {:else if name === 'move-v'}
    <path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4" />
  {:else if name === 'scissors'}
    <circle cx="6" cy="6" r="3" />
    <circle cx="6" cy="18" r="3" />
    <path d="M8.6 7.6 20 18M8.6 16.4 20 6" />
  {:else if name === 'minus'}
    <path d="M5 12h14" />
  {:else if name === 'plus'}
    <path d="M12 5v14M5 12h14" />
  {:else if name === 'download'}
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
  {:else if name === 'chevron-down'}
    <path d="m6 9 6 6 6-6" />
  {:else if name === 'alert'}
    <path d="M10.3 4.2 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" />
    <path d="M12 10v4M12 17.25h.01" />
  {:else if name === 'file-plus'}
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5M12 11v6M9 14h6" />
  {/if}
</svg>

<style>
  .icon {
    flex: none;
    display: block;
  }
</style>
