<script lang="ts">
  import { onMount } from 'svelte';
  import type { WorkingSpaceStyle } from '../../engine';
  import Icon from '../Icon.svelte';
  import { takeFiles } from '../files';

  interface Props {
    style: WorkingSpaceStyle;
    onfiles: (files: File[]) => void;
    focusChoose?: boolean;
  }

  let { style, onfiles, focusChoose = false }: Props = $props();

  let over = $state(false);
  let shortcutLabel = $state('Ctrl U');
  let area: HTMLElement;
  let input: HTMLInputElement;
  let choose: HTMLButtonElement;

  onMount(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) shortcutLabel = '⌘ U';
    if (focusChoose) choose.focus();
  });

  function dragging(e: DragEvent) {
    e.preventDefault();
    over = true;
  }

  function dropped(e: DragEvent) {
    e.preventDefault();
    over = false;
    onfiles([...(e.dataTransfer?.files ?? [])]);
  }

  const isChooseShortcut = (e: KeyboardEvent) => (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'u';

  function chooseByShortcut(e: KeyboardEvent) {
    if (e.defaultPrevented || !isChooseShortcut(e) || !area.checkVisibility()) return;
    e.preventDefault();
    input.click();
  }
</script>

<svelte:window onkeydown={chooseByShortcut} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
  bind:this={area}
  class="drop"
  class:over
  data-style={style}
  onclick={(e) => !(e.target as HTMLElement).closest('button') && input.click()}
  ondragenter={dragging}
  ondragover={dragging}
  ondragleave={() => (over = false)}
  ondrop={dropped}
>
  <span class="sheets" aria-hidden="true"><span class="s s1"></span><span class="s s2"></span><span class="s s3"></span></span>
  <p class="big">
    {#if over}Let go to add them{:else}<span class="fine">Drop PDFs here</span><span class="touch">Add your PDFs</span>{/if}
  </p>
  <p class="hint">
    <span class="fine">Past-year papers and tutorial sheets, up to 100 at once.</span><span class="touch"
      >From Files or your downloads, up to 100 at once.</span
    >
  </p>
  <button bind:this={choose} type="button" class="btn choose" aria-keyshortcuts="Control+U Meta+U" onclick={() => input.click()}>
    <Icon name="file-plus" size={20} /><span class="choose-text">Choose PDFs <kbd class="kbd-hint" aria-hidden="true">{shortcutLabel}</kbd></span>
  </button>
  <input
    bind:this={input}
    type="file"
    accept="application/pdf,.pdf"
    multiple
    hidden
    aria-label="Choose PDFs"
    onchange={(e) => onfiles(takeFiles(e))}
  />
</div>

<style>
  .drop {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 280px;
    padding: var(--space-4) var(--space-3);
    border: 1.5px solid var(--line-strong);
    border-radius: var(--radius-xs);
    background: var(--grain), var(--paper);
    color: var(--ink);
    text-align: center;
    cursor: pointer;
    box-sizing: border-box;
    transition:
      border-color var(--base),
      background-color var(--base);
  }
  .drop::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
  }
  .drop[data-style='lined']::before {
    background: var(--paper-lined);
  }
  .drop[data-style='grid']::before {
    background: var(--paper-grid);
  }
  .drop > * {
    position: relative;
  }
  .drop.over {
    border-color: var(--ink);
    background: var(--grain), color-mix(in srgb, var(--accent-soft) 55%, var(--paper));
  }
  @media (hover: hover) {
    .drop:hover {
      border-color: var(--ink-2);
    }
    .drop:hover .s1 {
      transform: rotate(-12deg) translate(-12px, 2px);
    }
    .drop:hover .s2 {
      transform: rotate(10deg) translate(12px, 2px);
    }
    .drop:hover .s3 {
      transform: translateY(-4px);
    }
  }
  .sheets {
    width: 48px;
    height: 60px;
    margin-bottom: var(--space-2);
  }
  .s {
    position: absolute;
    inset: 0;
    background: var(--paper);
    border: 1.5px solid var(--line-strong);
    border-radius: var(--radius-xs);
    transition: transform var(--base) var(--ease-out);
  }
  .s3 {
    border-color: var(--control);
    background:
      repeating-linear-gradient(to bottom, var(--line-strong) 0 1.5px, transparent 1.5px 9px) 9px 12px / 28px 28px no-repeat,
      var(--paper);
  }
  .s1 {
    transform: rotate(-9deg) translateX(-8px);
  }
  .s2 {
    transform: rotate(7deg) translateX(8px);
  }
  .drop.over .s1 {
    transform: rotate(-14deg) translate(-16px, 4px);
  }
  .drop.over .s2 {
    transform: rotate(12deg) translate(16px, 4px);
  }
  .drop.over .s3 {
    transform: translateY(-8px);
  }
  .big {
    margin: 0;
    padding: 0 6px;
    border-radius: var(--radius-xs);
    font: 600 26px/1.2 var(--font-display);
    letter-spacing: -0.01em;
  }
  .hint {
    max-width: 44ch;
    margin: 6px 0 20px;
    padding: 0 6px;
    border-radius: var(--radius-xs);
    color: var(--ink-2);
    font-size: 15px;
  }
  .drop:not([data-style='blank']):not(.over) :is(.big, .hint) {
    background: color-mix(in srgb, var(--paper) 85%, transparent);
  }
  .choose {
    height: 48px;
    padding: 0 22px;
    font-size: 16px;
    font-weight: 600;
  }
  .choose-text {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  kbd {
    padding: 2px 5px;
    border: 1px solid color-mix(in srgb, currentColor 45%, transparent);
    border-bottom-width: 2px;
    border-radius: 4px;
    font: 500 13px/1 var(--font-ui);
  }
  .touch {
    display: none;
  }
  @media (hover: none) and (pointer: coarse) {
    .fine {
      display: none;
    }
    .touch {
      display: inline;
    }
  }
  @media (max-width: 40rem) {
    .drop {
      min-height: 240px;
      padding: 28px var(--space-2);
    }
    .big {
      font-size: 23px;
    }
    .choose {
      width: 100%;
      max-width: 22rem;
    }
  }
</style>
