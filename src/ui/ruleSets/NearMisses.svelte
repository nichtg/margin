<script lang="ts">
  import type { RuleSetField } from '../../ruleSets/validate';
  import type { NearMissReport } from './preview';

  interface Props {
    report: NearMissReport;
    result: string | null;
    list?: HTMLElement;
    onpoint: (group: number | null, scroll?: boolean) => void;
    onshowfield: (field: RuleSetField) => void;
    onfix: (group: number) => void;
    onundo: () => void;
  }

  let { report, result, list = $bindable(), onpoint, onshowfield, onfix, onundo }: Props = $props();
</script>

{#snippet line(sentence: string, group: number)}
  <button
    type="button"
    class="line"
    onmouseenter={() => onpoint(group)}
    onmouseleave={() => onpoint(null)}
    onfocus={() => onpoint(group)}
    onblur={() => onpoint(null)}
    onclick={() => onpoint(group, true)}>{sentence}</button
  >
  <button type="button" class="link show-it" onclick={() => onpoint(group, true)}>Show it on the page</button>
{/snippet}

{#if report.kind === 'fixable'}
  <div class="near-misses" bind:this={list}>
    {#if report.headline}<p class="head">{report.headline}</p>{/if}
    <ul>
      {#each report.lines as item, i (i)}
        {#if item.kind === 'miss'}
          {@const group = report.groups[item.group]}
          <li class="miss">
            {@render line(group.sentence, item.group)}
            <button type="button" data-fix={group.form} onclick={() => onfix(item.group)}>{group.button}</button>
          </li>
        {:else if item.undo}
          <li class="miss done">
            <span class="said"><b>{item.sentence}</b>{result ? ` ${result}` : ''}</span>
            <button type="button" data-undo onclick={onundo}>Undo</button>
          </li>
        {:else}
          <li class="miss done"><span class="said">{item.sentence}</span></li>
        {/if}
      {/each}
    </ul>
  </div>
{:else if report.kind === 'nothing-fixable'}
  <div class="near-misses">
    <p class="miss"><b>No questions found.</b> <button type="button" class="link" onclick={() => onshowfield('questionLabel.words')}>Check the question labels</button></p>
  </div>
{:else if report.kind === 'pattern'}
  <div class="near-misses">
    <div class="miss">
      <b>No questions found.</b>
      {#if report.sentence}{@render line(report.sentence, 0)}{/if}
      <button type="button" class="edit" onclick={() => onshowfield('questionLabel.advancedPattern')}>Edit the pattern</button>
    </div>
  </div>
{/if}

<style>
  .near-misses {
    grid-column: 1 / -1;
    justify-self: center;
    width: min(780px, 100%);
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .head {
    margin: 0;
    font: 600 15px/1.45 var(--font-ui);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .miss {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-1) 14px;
    margin: 0;
    padding: 10px 12px 10px 16px;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-xs);
    background: var(--paper);
    font: 400 15px/1.45 var(--font-ui);
  }
  .miss b {
    font-weight: 600;
  }
  .done {
    background: color-mix(in srgb, var(--ok) 7%, var(--paper));
  }
  .said {
    flex: 1 1 260px;
  }
  .miss:has(.line:focus-visible) {
    border-color: var(--ink-2);
  }
  .line,
  .link {
    min-height: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    color: var(--ink);
    font: inherit;
    white-space: normal;
    text-align: left;
  }
  .line {
    flex: 1 1 260px;
    justify-content: flex-start;
    min-height: 32px;
  }
  .link {
    font-weight: 600;
    font-size: 14px;
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
  }
  .line:active,
  .link:active {
    background: transparent;
    box-shadow: none;
  }
  .show-it {
    display: none;
  }
  @media (hover: hover) {
    .miss:has(.line:hover) {
      border-color: var(--ink-2);
    }
    .line:hover:not(:disabled),
    .link:hover:not(:disabled) {
      border-color: transparent;
      background: transparent;
      box-shadow: none;
      transform: none;
    }
    .link:hover:not(:disabled) {
      text-decoration-color: var(--ink-2);
    }
  }
  @media (width < 56.25rem) {
    .show-it {
      display: inline-flex;
      min-height: 44px;
    }
  }
</style>
