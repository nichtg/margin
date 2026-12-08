<!--
  PROTOTYPE, throwaway. Question: should the landing page's feature section live in the hero
  page's margins as notes, or stay a card grid drawn flat? Variants switch via ?variant=.
  Not production code; lives on prototype branches only (prototype/landing-features, prototype/landing-final-plus).
-->
<script lang="ts">
  import Landing from '../Landing.svelte';
  import VariantNotes from './VariantNotes.svelte';
  import VariantFlat from './VariantFlat.svelte';
  import VariantNotesB from './VariantNotesB.svelte';
  import VariantHeroLab from './VariantHeroLab.svelte';
  import VariantFinal from './VariantFinal.svelte';
  import InUseDial from './inuse/InUseDial.svelte';
  import InUseDesk from './inuse/InUseDesk.svelte';
  import InUseDeskCrop from './inuse/InUseDeskCrop.svelte';
  import InUseDeskStack from './inuse/InUseDeskStack.svelte';
  import InUseDeskPan from './inuse/InUseDeskPan.svelte';
  import EditVerbs from './editor/EditVerbs.svelte';
  import EditParts from './editor/EditParts.svelte';
  import EditTools from './editor/EditTools.svelte';
  import EditNotes from './editor/EditNotes.svelte';
  import InUseSwatches from './inuse/InUseSwatches.svelte';
  import InUseUnfold from './inuse/InUseUnfold.svelte';

  const variants = [
    { key: 'stack-edit-verbs', name: 'VERDICT: final + desk stack + verb-led fix rows', component: VariantFinal, props: { inUse: InUseDeskStack, editorCopy: EditVerbs } },
    { key: 'final', name: 'Final: notes-b + hero-lab picks', component: VariantFinal },
    { key: 'final-dial', name: 'Ready to write on: live space picker', component: VariantFinal, props: { inUse: InUseDial } },
    { key: 'final-desk', name: 'Ready to write on: true-scale desk', component: VariantFinal, props: { inUse: InUseDesk } },
    { key: 'final-desk-crop', name: 'Desk, mobile: close-up crop', component: VariantFinal, props: { inUse: InUseDeskCrop } },
    { key: 'final-desk-stack', name: 'Desk, mobile: stacked objects', component: VariantFinal, props: { inUse: InUseDeskStack } },
    { key: 'stack-edit-parts', name: 'Desk stack + fix-the-split points: worksheet sub-parts (a)(b)(c)', component: VariantFinal, props: { inUse: InUseDeskStack, editorCopy: EditParts } },
    { key: 'stack-edit-tools', name: 'Desk stack + fix-the-split points: tool palette', component: VariantFinal, props: { inUse: InUseDeskStack, editorCopy: EditTools } },
    { key: 'stack-edit-notes', name: 'Desk stack + fix-the-split points: margin notes', component: VariantFinal, props: { inUse: InUseDeskStack, editorCopy: EditNotes } },
    { key: 'final-desk-pan', name: 'Desk, mobile: pan across the desk', component: VariantFinal, props: { inUse: InUseDeskPan } },
    { key: 'final-swatches', name: 'Ready to write on: paper swatches', component: VariantFinal, props: { inUse: InUseSwatches } },
    { key: 'final-unfold', name: 'Ready to write on: page opens up', component: VariantFinal, props: { inUse: InUseUnfold } },
    { key: 'current', name: 'Current page', component: Landing },
    { key: 'notes', name: 'Margin notes, edge pointers', component: VariantNotes },
    { key: 'notes-b', name: 'Margin notes, whole-page brace', component: VariantNotesB },
    { key: 'hero-lab', name: 'Hero lab: mark, nav button, copy, highlight', component: VariantHeroLab },
    { key: 'flat', name: 'Flat cards, stitched', component: VariantFlat },
  ];

  const initial = new URLSearchParams(location.search).get('variant');
  let index = $state(Math.max(0, variants.findIndex((v) => v.key === initial)));
  const current = $derived(variants[index]);

  function go(step: number) {
    index = (index + step + variants.length) % variants.length;
    const url = new URL(location.href);
    url.searchParams.set('variant', variants[index].key);
    history.replaceState(null, '', url);
    window.scrollTo(0, 0);
  }

  function onKey(e: KeyboardEvent) {
    const t = e.target as HTMLElement | null;
    if (t && (t.closest('input, textarea, [contenteditable]'))) return;
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  }
</script>

<svelte:window onkeydown={onKey} />

{#key current.key}
  {@const C = current.component as import('svelte').Component<any>}
  <C {...(current.props ?? {})} />
{/key}

{#if import.meta.env.DEV}
  <div class="proto-bar" role="toolbar" aria-label="Prototype variant">
    <button type="button" onclick={() => go(-1)} aria-label="Previous variant">←</button>
    <span><b>{current.key}</b> · {current.name}</span>
    <button type="button" onclick={() => go(1)} aria-label="Next variant">→</button>
  </div>
{/if}

<style>
  .proto-bar {
    position: fixed;
    left: 50%;
    bottom: 16px;
    transform: translateX(-50%);
    z-index: 9999;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 6px 8px;
    border-radius: 999px;
    background: #1d4ed8;
    color: #fff;
    font: 13px/1 system-ui, sans-serif;
    box-shadow: 0 6px 20px rgb(0 0 0 / 0.3);
  }
  .proto-bar button {
    all: unset;
    cursor: pointer;
    padding: 6px 10px;
    border-radius: 999px;
  }
  .proto-bar button:hover,
  .proto-bar button:focus-visible {
    background: rgb(255 255 255 / 0.2);
  }
</style>
