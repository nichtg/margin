<script lang="ts">
  import { Toolbar, Tooltip } from 'bits-ui';
  import { tick } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { MEDIA } from '../breakpoints';
  import { isShortcut, zoomByKey } from '../editor/editor';
  import { keepTabStop } from '../editor/tabStop';
  import ZoomControl from '../editor/ZoomControl.svelte';

  let { zoom = $bindable() }: { zoom: number } = $props();

  const narrow = new MediaQuery(MEDIA.narrowEditor);
  let toolbar = $state<HTMLElement | null>(null);

  $effect(() => {
    void [zoom, narrow.current];
    void tick().then(() => keepTabStop(toolbar));
  });

  function onkey(event: KeyboardEvent) {
    if (!isShortcut(event)) return;
    const zoomed = zoomByKey(event.key, zoom);
    if (zoomed === null) return;
    zoom = zoomed;
    event.preventDefault();
  }
</script>

<svelte:window onkeydown={onkey} />

{#if !narrow.current}
  <Tooltip.Provider delayDuration={400}>
    <Toolbar.Root aria-label="Preview zoom" bind:ref={toolbar}>
      {#snippet child({ props })}
        <div {...props} class="preview-zoom"><ZoomControl bind:zoom /></div>
      {/snippet}
    </Toolbar.Root>
  </Tooltip.Provider>
{/if}

<style>
  .preview-zoom {
    flex: none;
    margin-left: auto;
  }
</style>
