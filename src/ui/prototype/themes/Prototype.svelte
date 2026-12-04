<script lang="ts">
  // PROTOTYPE, throwaway: ?variant=A|B|C, ?page=landing|empty|rules|tool|errors, ?flow=A|B|C, ?menu=1, ?zip=fail,
  // ?src=own|picked (flow A rule set mode on "Your paper") and ?edit=1 (rule set mode from the workspace).
  import Landing from './Landing.svelte';
  import Tool from './Tool.svelte';
  import './themes.css';

  const VARIANTS = [
    { key: 'A', name: 'Graphite' },
    { key: 'B', name: 'Oxblood' },
    { key: 'C', name: 'Library green' },
  ];
  const PAGES = [
    { key: 'landing', name: 'landing' },
    { key: 'empty', name: 'empty' },
    { key: 'rules', name: 'edit rule set' },
    { key: 'tool', name: 'workspace' },
    { key: 'errors', name: 'failures' },
  ] as const;
  type Page = (typeof PAGES)[number]['key'];
  const FLOWS = [
    { key: 'A', name: 'set-up card' },
    { key: 'B', name: 'drawer' },
    { key: 'C', name: 'side by side' },
  ] as const;
  type Flow = (typeof FLOWS)[number]['key'];

  const params = new URLSearchParams(location.search);
  let variant = $state(VARIANTS.some((v) => v.key === params.get('variant')) ? params.get('variant')! : 'A');
  let page = $state<Page>(PAGES.some((p) => p.key === params.get('page')) ? (params.get('page') as Page) : 'landing');
  let flow = $state<Flow>(FLOWS.some((f) => f.key === params.get('flow')) ? (params.get('flow') as Flow) : 'A');
  let menu = $state(params.get('menu') === '1');
  // Q31b: ?src=own|picked starts rule set mode on "Your paper" (before any drop: nothing chosen yet, or a chosen PDF);
  // ?edit=1 on the workspace opens rule set mode from there, on the selected paper.
  const SRCS = [
    { key: 'sample', name: 'sample paper' },
    { key: 'own', name: 'your paper' },
    { key: 'picked', name: 'your paper, chosen' },
  ] as const;
  type Src = (typeof SRCS)[number]['key'];
  let src = $state<Src>(SRCS.some((s) => s.key === params.get('src')) ? (params.get('src') as Src) : 'sample');
  let edit = $state(params.get('edit') === '1');
  const zip = params.get('zip') === 'fail';
  // ?hold=1 stops the fake batch halfway, so screenshots can catch the progress state.
  const hold = params.get('hold') === '1';

  const current = $derived(VARIANTS.find((v) => v.key === variant)!);
  const showFlow = $derived(page === 'empty' || page === 'rules');

  $effect(() => {
    const p = new URLSearchParams({ variant, page });
    if (showFlow) p.set('flow', flow);
    if (menu) p.set('menu', '1');
    if (page === 'rules' && flow === 'A' && src !== 'sample') p.set('src', src);
    if (edit && (page === 'tool' || page === 'errors')) p.set('edit', '1');
    if (zip && page === 'errors') p.set('zip', 'fail');
    if (hold) p.set('hold', '1');
    history.replaceState(null, '', `?${p}`);
    document.documentElement.dataset.theme = variant;
  });

  function cycle(step: number) {
    const i = VARIANTS.findIndex((v) => v.key === variant);
    variant = VARIANTS[(i + step + VARIANTS.length) % VARIANTS.length].key;
  }

  function onKey(e: KeyboardEvent) {
    const t = e.target as HTMLElement;
    if (t.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'ArrowLeft') cycle(-1);
    if (e.key === 'ArrowRight') cycle(1);
  }
</script>

<svelte:window onkeydown={onKey} />

{#if page === 'landing'}
  <Landing onstart={() => (page = 'empty')} />
{:else}
  <Tool
    mode={page}
    {flow}
    {zip}
    {hold}
    {src}
    bind:edit
    bind:menu
    ondrop={() => (page = 'tool')}
    onhome={() => (page = 'landing')}
    onedit={() => (page = 'rules')}
    ondone={() => (page = 'empty')}
  />
{/if}

{#if import.meta.env.DEV}
  <div class="switcher" role="toolbar" aria-label="Prototype switcher">
    <button onclick={() => cycle(-1)} aria-label="Previous theme">←</button>
    <span>{current.key} ({current.name})</span>
    <button onclick={() => cycle(1)} aria-label="Next theme">→</button>
    <span class="sep"></span>
    {#each PAGES as p (p.key)}
      <button class:on={page === p.key} onclick={() => (page = p.key)}>{p.name}</button>
    {/each}
    {#if showFlow}
      <span class="sep"></span>
      <span>Q31 flow</span>
      {#each FLOWS as f (f.key)}
        <button class:on={flow === f.key} onclick={() => (flow = f.key)} title={f.name}>{f.key} {f.name}</button>
      {/each}
    {/if}
    {#if page === 'rules' && flow === 'A'}
      <span class="sep"></span>
      <span>Q31b preview</span>
      {#each SRCS as s (s.key)}
        <button class:on={src === s.key} onclick={() => (src = s.key)}>{s.name}</button>
      {/each}
    {/if}
    {#if page === 'tool' || page === 'errors'}
      <span class="sep"></span>
      <button class:on={edit} onclick={() => (edit = !edit)}>edit from workspace</button>
    {/if}
    {#if page !== 'landing'}
      <span class="sep"></span>
      <button class:on={menu} onclick={() => (menu = !menu)}>chip menu</button>
    {/if}
  </div>
{/if}

<style>
  .switcher {
    position: fixed;
    bottom: 16px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 6px;
    width: max-content;
    max-width: calc(100vw - 32px);
    padding: 6px 10px;
    background: #ff2d78;
    color: white;
    font: 600 13px/1 system-ui, sans-serif;
    border-radius: 24px;
    box-shadow: 0 6px 24px rgb(0 0 0 / 0.3);
    z-index: 1000;
    box-sizing: border-box;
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
