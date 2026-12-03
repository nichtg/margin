<script lang="ts">
  // PROTOTYPE, throwaway: Graphite (A) is the default; three accents (?variant=A|B|C) across three screens (?page=landing|empty|tool).
  import Landing from './Landing.svelte';
  import Tool from './Tool.svelte';
  import './themes.css';

  const VARIANTS = [
    { key: 'A', name: 'Graphite' },
    { key: 'B', name: 'Oxblood' },
    { key: 'C', name: 'Library green' },
  ];
  const PAGES = ['landing', 'empty', 'tool'] as const;
  type Page = (typeof PAGES)[number];

  const params = new URLSearchParams(location.search);
  let variant = $state(VARIANTS.some((v) => v.key === params.get('variant')) ? params.get('variant')! : 'A');
  let page = $state<Page>(PAGES.includes(params.get('page') as Page) ? (params.get('page') as Page) : 'landing');

  const current = $derived(VARIANTS.find((v) => v.key === variant)!);

  $effect(() => {
    const p = new URLSearchParams({ variant, page });
    history.replaceState(null, '', `?${p}`);
    document.documentElement.dataset.theme = variant;
  });

  function cycle(step: number) {
    const i = VARIANTS.findIndex((v) => v.key === variant);
    variant = VARIANTS[(i + step + VARIANTS.length) % VARIANTS.length].key;
  }

  function onKey(e: KeyboardEvent) {
    const t = e.target as HTMLElement;
    if (t.closest('input, textarea, [contenteditable]')) return;
    if (e.key === 'ArrowLeft') cycle(-1);
    if (e.key === 'ArrowRight') cycle(1);
  }
</script>

<svelte:window onkeydown={onKey} />

{#if page === 'landing'}
  <Landing onstart={() => (page = 'empty')} />
{:else}
  <Tool empty={page === 'empty'} ondrop={() => (page = 'tool')} onhome={() => (page = 'landing')} />
{/if}

{#if import.meta.env.DEV}
  <div class="switcher" role="toolbar" aria-label="Prototype switcher">
    <button onclick={() => cycle(-1)} aria-label="Previous theme">←</button>
    <span>{current.key} ({current.name})</span>
    <button onclick={() => cycle(1)} aria-label="Next theme">→</button>
    <span class="sep"></span>
    {#each PAGES as p (p)}
      <button class:on={page === p} onclick={() => (page = p)}>{p}</button>
    {/each}
  </div>
{/if}

<style>
  .switcher {
    position: fixed;
    bottom: 16px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    background: #ff2d78;
    color: white;
    font: 600 13px/1 system-ui, sans-serif;
    border-radius: 999px;
    box-shadow: 0 6px 24px rgb(0 0 0 / 0.3);
    z-index: 1000;
  }
  .switcher button {
    background: rgb(255 255 255 / 0.15);
    color: inherit;
    border: 0;
    border-radius: 999px;
    padding: 5px 10px;
    font: inherit;
    cursor: pointer;
  }
  .switcher button.on {
    background: white;
    color: #ff2d78;
  }
  .sep {
    width: 1px;
    height: 18px;
    background: rgb(255 255 255 / 0.4);
    margin: 0 4px;
  }
</style>
