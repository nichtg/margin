<script lang="ts">
  // PROTOTYPE, throwaway: editing a rule set. "full" takes over the window (flow A); "drawer" slides in over the drop page (flow B).
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { ms } from './reveal';
  import Icon from './Icon.svelte';
  import RuleFields from './RuleFields.svelte';
  import SamplePaper from './SamplePaper.svelte';

  let { layout, onclose }: { layout: 'full' | 'drawer'; onclose: () => void } = $props();

  let subparts = $state(true);
  let top = $state(9);
  let bottom = $state(7);
  const found = $derived(`Finds 5 questions${subparts ? ' · 7 sub-parts' : ''}`);

  function key(e: KeyboardEvent) {
    if (layout === 'drawer' && e.key === 'Escape') onclose();
  }
</script>

<svelte:window onkeydown={key} />

{#snippet head()}
  <div class="title">
    <span class="label">Editing rule set</span>
    <h1>NUS Past Year (Question N)</h1>
  </div>
  <div class="grow"></div>
  <button class="btn ghost small" onclick={onclose}>Cancel</button>
  <button class="btn small" onclick={onclose}><Icon name="check" size={18} />Done</button>
{/snippet}

{#snippet note()}
  <p class="note">
    <Icon name="file-plus" size={18} />
    <span>Built-in sample paper. <button class="link">Preview with one of yours</button></span>
  </p>
{/snippet}

{#snippet phoneBlock()}
  <div class="phone-block">
    <Icon name="monitor" size={28} />
    <h2>Editing rule sets needs a larger screen</h2>
    <p>Open Margin on a tablet or computer to change this rule set. You can still pick, import and share rule sets here.</p>
    <button class="btn ghost" onclick={onclose}><Icon name="arrow-left" size={18} />Back</button>
  </div>
{/snippet}

{#if layout === 'full'}
  <div class="full" in:fade={{ duration: ms(200) }}>
    <header class="bar">{@render head()}</header>
    <div class="body">
      <aside class="side" aria-label="Rule set settings">
        <RuleFields bind:subparts bind:top bind:bottom />
      </aside>
      <section class="stage" aria-label="Preview">
        <div class="stagebar">
          {@render note()}
          <span class="found"><span class="dot"></span>{found}</span>
        </div>
        <div class="pages">
          <SamplePaper page={1} {subparts} bind:top bind:bottom />
          <SamplePaper page={2} {subparts} bind:top bind:bottom />
        </div>
      </section>
    </div>
    {@render phoneBlock()}
  </div>
{:else}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="scrim" onclick={onclose} transition:fade={{ duration: ms(200) }}></div>
  <div class="drawer" role="dialog" aria-modal="true" aria-label="Edit rule set" transition:fly={{ x: 640, duration: ms(320), easing: cubicOut, opacity: 1 }}>
    <header class="dhead">{@render head()}</header>
    <div class="dbody">
      <div class="dfields">
        <RuleFields bind:subparts bind:top bind:bottom />
      </div>
      <div class="dpreview" aria-label="Preview">
        <div class="dptitle">
          <span class="label">Preview</span>
          <span class="found"><span class="dot"></span>{found}</span>
        </div>
        <div class="dpbody">
          <SamplePaper page={1} {subparts} bind:top bind:bottom />
          {@render note()}
        </div>
      </div>
    </div>
    {@render phoneBlock()}
  </div>
{/if}

<style>
  .full {
    height: 100vh;
    height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  .bar,
  .dhead {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 56px;
    padding: 0 16px 0 20px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    flex: none;
  }
  .bar {
    box-shadow: var(--e1);
    position: relative;
    z-index: 2;
  }
  .title {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }
  .title .label {
    line-height: 14px;
  }
  .title h1 {
    margin: 0;
    font: 500 18px/1.2 var(--font-display);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .grow {
    flex: 1;
  }
  .body {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 380px minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }
  .side {
    overflow: auto;
    background: var(--surface);
    border-right: 1px solid var(--line);
  }
  .stage {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: var(--sunken);
  }
  /* Same 52px band as the first settings row on the left, so both rules line up. */
  .stagebar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    height: 52px;
    box-sizing: border-box;
    padding: 0 24px;
    white-space: nowrap;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    flex: none;
  }
  .note {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin: 0;
    font-size: 14px;
    line-height: 20px;
    color: var(--muted);
  }
  .note :global(.icon) {
    margin-top: 1px;
    color: var(--ink);
  }
  .link {
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    font-weight: 500;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: var(--line-strong);
    cursor: pointer;
  }
  .link:hover {
    text-decoration-color: currentColor;
  }
  .found {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex: none;
    font-size: 13px;
    color: var(--ink);
    font-weight: 500;
  }
  .pages {
    flex: 1;
    overflow: auto;
    padding: 32px;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 420px));
    justify-content: center;
    align-content: start;
    gap: 32px;
  }
  .phone-block {
    display: none;
  }

  .scrim {
    position: fixed;
    inset: 0;
    z-index: 30;
    background: rgb(35 32 27 / 0.32);
  }
  .drawer {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 31;
    width: max(60vw, 600px);
    display: flex;
    flex-direction: column;
    background: var(--surface);
    border-left: 1px solid var(--line);
    box-shadow: var(--e3), -24px 0 64px -24px rgb(60 45 20 / 0.3);
  }
  .dbody {
    flex: 1;
    min-height: 0;
    display: grid;
    /* The preview gets a fixed, real-size column (the page draws at about 360px, as in the full editor), never a shrunken one. */
    grid-template-columns: minmax(300px, 1fr) 400px;
    grid-template-rows: minmax(0, 1fr);
  }
  .dfields {
    overflow: auto;
    border-right: 1px solid var(--line);
  }
  .dpreview {
    overflow: auto;
    background: var(--sunken);
  }
  .dptitle {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    height: 52px;
    box-sizing: border-box;
    padding: 0 20px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    white-space: nowrap;
  }
  .dpbody {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 20px;
  }
  .dpreview .note {
    font-size: 13px;
  }

  @media (max-width: 75rem) {
    .body {
      grid-template-columns: 340px minmax(0, 1fr);
    }
    .pages {
      grid-template-columns: minmax(0, 440px);
      padding: 24px;
    }
    .drawer {
      width: min(80vw, 720px);
    }
  }

  @media (max-width: 40rem) {
    .bar,
    .body,
    .dhead,
    .dbody {
      display: none;
    }
    /* Same background as the full-window version (flow A), so the page looks the same whichever way it opened. */
    .drawer {
      width: 100%;
      background: var(--bg) var(--grain);
      border-left: 0;
    }
    .phone-block {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 32px 24px;
      text-align: center;
    }
    .phone-block h2 {
      margin: 8px 0 0;
      font: 500 24px/1.25 var(--font-display);
    }
    .phone-block p {
      margin: 0 0 12px;
      color: var(--muted);
      line-height: 1.55;
    }
  }
</style>
