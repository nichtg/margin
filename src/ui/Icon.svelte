<script lang="ts" module>
  // Inline stroke icons, drawn on a 24px grid. Decorative: label the control that holds one.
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
    | 'file-plus'
    | 'check'
    | 'edit'
    | 'copy'
    | 'link'
    | 'save'
    | 'trash'
    | 'upload'
    | 'x'
    | 'refresh'
    | 'file-broken'
    | 'scan'
    | 'search'
    | 'chevron-right'
    | 'arrow-left'
    | 'grip'
    | 'monitor';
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
  {:else if name === 'check'}
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  {:else if name === 'edit'}
    <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
    <path d="m13.5 6.5 4 4" />
  {:else if name === 'copy'}
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
  {:else if name === 'link'}
    <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
    <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
  {:else if name === 'save'}
    <path d="M12 3v11M7.5 9.5 12 14l4.5-4.5" />
    <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
  {:else if name === 'trash'}
    <path d="M4 7h16M10 11v6M14 11v6" />
    <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7" />
  {:else if name === 'upload'}
    <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" />
    <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
  {:else if name === 'x'}
    <path d="M6 6l12 12M18 6 6 18" />
  {:else if name === 'refresh'}
    <path d="M20 11a8 8 0 0 0-14.6-4.5L4 8" />
    <path d="M4 3.5V8h4.5" />
    <path d="M4 13a8 8 0 0 0 14.6 4.5L20 16" />
    <path d="M20 20.5V16h-4.5" />
  {:else if name === 'file-broken'}
    <path d="M14 3H7a2 2 0 0 0-2 2v6l2.5 1.5L10 10l2.5 2.5L15 10l2.5 1.5L19 10.5V8z" />
    <path d="M14 3v5h5M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
  {:else if name === 'scan'}
    <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
    <path d="M4 12h16" />
  {:else if name === 'search'}
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4.4-4.4" />
  {:else if name === 'chevron-right'}
    <path d="m9 6 6 6-6 6" />
  {:else if name === 'arrow-left'}
    <path d="M19 12H5M11 6l-6 6 6 6" />
  {:else if name === 'grip'}
    <path d="M8 9h8M8 12h8M8 15h8" />
  {:else if name === 'monitor'}
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 16v4" />
  {/if}
</svg>

<style>
  .icon {
    flex: none;
    display: block;
  }
</style>
