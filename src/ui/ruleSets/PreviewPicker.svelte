<script lang="ts">
  import type { BatchSource } from '../../batch';
  import { paperGroups, paperKey, PREVIEW_ONLY, type PreviewPaper } from '../../workspace';
  import Icon from '../Icon.svelte';
  import FileName from '../workspace/FileName.svelte';

  interface Props {
    shown: PreviewPaper;
    picked: string | null;
    papers: PreviewPaper[];
    previewOnly: BatchSource | null;
    onpick: (key: string) => void;
    onchoose: () => void;
  }

  let { shown, picked, papers, previewOnly, onpick, onchoose }: Props = $props();

  const groups = $derived(paperGroups(papers));
</script>

<div class="picker">
  <label class="ppick">
    <span class="ppick-name"><FileName name={shown.name} /></span>
    <Icon name="chevron-down" size={16} />
    <select aria-label="Paper to preview" value={picked} onchange={(e) => onpick(e.currentTarget.value)}>
      {#if groups}
        {#each groups as group (group.course)}
          <optgroup label={group.course}>
            {#each group.papers as p (p.id)}<option value={paperKey(p)}>{p.name}</option>{/each}
          </optgroup>
        {/each}
      {:else}
        {#each papers as p (p.id)}<option value={paperKey(p)}>{p.name}</option>{/each}
      {/if}
      {#if previewOnly}<option value={PREVIEW_ONLY}>{previewOnly.name} (preview only)</option>{/if}
    </select>
  </label>
  <button type="button" class="choose" onclick={onchoose}><Icon name="file-plus" size={18} /><span class="choose-text">Choose a PDF…</span></button>
</div>

<style>
  .picker {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    min-width: 0;
  }
  .ppick {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 36px;
    width: 240px;
    min-width: 120px;
    flex: 0 1 auto;
    padding: 0 10px 0 12px;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-sm);
    background: var(--raised);
    box-sizing: border-box;
  }
  .ppick:has(select:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .ppick-name {
    flex: 1;
    min-width: 0;
    font-weight: 500;
  }
  .ppick :global(.icon) {
    flex: none;
    color: var(--muted);
  }
  .ppick select {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }
  @media (hover: hover) {
    .ppick:hover {
      border-color: var(--control);
    }
  }
  .choose :global(.icon) {
    display: none;
  }
  @media (width < 56.25rem) {
    .ppick {
      flex: 1;
      min-width: 0;
      box-shadow: var(--press-edge);
    }
    .choose {
      flex: none;
      width: 44px;
      padding: 0;
    }
    .choose :global(.icon) {
      display: block;
    }
    .choose-text {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }
  @media (max-width: 40rem) {
    .ppick {
      height: 44px;
    }
  }
</style>
