<script lang="ts">
  // PROTOTYPE, throwaway: the rule set editor's sections as collapsible groups of mock fields. Each closed group shows a one-line summary.
  import { slide } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { ms } from './reveal';
  import Icon from './Icon.svelte';

  interface Props {
    subparts?: boolean;
    top?: number;
    bottom?: number;
    initiallyOpen?: string[];
    // Sections another part of the page already shows, such as the name in the chip and the batch settings beside the drop zone.
    omit?: string[];
  }
  let {
    subparts = $bindable(true),
    top = $bindable(9),
    bottom = $bindable(7),
    initiallyOpen = ['name', 'labels'],
    omit = [],
  }: Props = $props();

  // svelte-ignore state_referenced_locally
  let opened = $state<string[]>([...initiallyOpen]);
  const toggle = (k: string) => (opened = opened.includes(k) ? opened.filter((x) => x !== k) : [...opened, k]);

  let name = $state('NUS Past Year (Question N)');
  let words = $state('Question, Q');
  let after = $state<string[]>(['.']);
  // "nothing" excludes the symbols: picking it clears them, and picking a symbol clears it.
  function pickAfter(p: string) {
    if (p === 'nothing') after = after.includes(p) ? [] : ['nothing'];
    else after = flip(after.filter((x) => x !== 'nothing'), p);
  }
  let letter = $state(false);
  let lineStart = $state(true);
  let partStyles = $state<string[]>(['(a)', '(i)']);
  let mcq = $state(false);
  let zones = $state<'auto' | 'manual'>('manual');
  let end = $state<'auto' | 'manual' | 'none'>('auto');
  const flip = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const sections = $derived([
    { k: 'name', title: 'Name', summary: name },
    { k: 'labels', title: 'Question labels', summary: `${words.split(',')[0].trim() || 'Bare numbers'} 3 · ${lineStart ? 'start of a line' : 'anywhere'}` },
    { k: 'parts', title: 'Sub-parts', summary: `${partStyles.join(' ') || 'None'} · ${subparts ? 'split' : 'kept whole'}` },
    { k: 'defaults', title: 'Defaults', summary: '½ page of space · no cover page' },
    { k: 'zones', title: 'Ignore zones', summary: zones === 'auto' ? 'Found automatically' : `Top ${top}% · bottom ${bottom}%` },
    { k: 'end', title: 'End marker', summary: end === 'auto' ? 'Found automatically' : end === 'manual' ? '“End of paper”' : 'None' },
  ].filter((s) => !omit.includes(s.k)));
</script>

<div class="fields">
  {#each sections as s (s.k)}
    {@const open = opened.includes(s.k)}
    <section class="sec" class:open>
      <h3>
        <button class="shead" aria-expanded={open} onclick={() => toggle(s.k)}>
          <span class="stitle">{s.title}</span>
          {#if !open}<span class="ssum">{s.summary}</span>{/if}
          <Icon name="chevron-down" size={16} />
        </button>
      </h3>
      {#if open}
        <div class="sbody" transition:slide={{ duration: ms(200), easing: cubicOut }}>
          {#if s.k === 'name'}
            <input class="f-input" aria-label="Name" bind:value={name} />
          {:else if s.k === 'labels'}
            <label class="f-field">
              <span class="f-label">Label words</span>
              <input class="f-input" bind:value={words} placeholder="Question, Q" />
              <span class="f-help">Separate words with commas. Leave empty for bare numbers.</span>
            </label>
            <label class="f-field">
              <span class="f-label">Number style</span>
              <select class="f-input">
                <option>3</option><option selected>3.</option><option>3)</option><option>(3)</option><option>iii or III</option>
              </select>
            </label>
            <div class="f-field">
              <span class="f-label" id="after-n">After the number</span>
              <div class="f-toggles" role="group" aria-labelledby="after-n">
                {#each ['nothing', ':', '.', ')', '-'] as p (p)}
                  <button class:word={p === 'nothing'} aria-pressed={after.includes(p)} onclick={() => pickAfter(p)}>{p}</button>
                {/each}
              </div>
            </div>
            <label class="f-check"><input type="checkbox" bind:checked={letter} />Allow a letter after the number, like 7A</label>
            <label class="f-check"><input type="checkbox" bind:checked={lineStart} />Only at the start of a line</label>
            <details class="adv">
              <summary>Advanced pattern</summary>
              <label class="f-field">
                <span class="f-label">Regular expression</span>
                <input class="f-input code" placeholder="e.g. Q(\d+[A-Z]?)\)" />
                <span class="f-help">Replaces the options above. The question number is the first group in brackets.</span>
              </label>
            </details>
          {:else if s.k === 'parts'}
            <div class="f-field">
              <span class="f-label" id="part-styles">Sub-part styles</span>
              <div class="f-toggles" role="group" aria-labelledby="part-styles">
                {#each ['(a)', 'a)', '(i)', 'i.'] as p (p)}
                  <button aria-pressed={partStyles.includes(p)} onclick={() => (partStyles = flip(partStyles, p))}>{p}</button>
                {/each}
              </div>
            </div>
            <div class="f-field">
              <span class="f-label">Split into sub-parts for</span>
              <label class="f-check"><input type="checkbox" bind:checked={subparts} />Structured questions</label>
              <label class="f-check"><input type="checkbox" bind:checked={mcq} />Multiple-choice questions</label>
            </div>
          {:else if s.k === 'defaults'}
            <label class="f-field">
              <span class="f-label">Working space under each question</span>
              <select class="f-input"><option>¼ page</option><option selected>½ page</option><option>1 page</option><option>Own page</option></select>
              <span class="f-help">Each batch starts with this; you can change it before you drop.</span>
            </label>
            <label class="f-check"><input type="checkbox" />Keep the cover page and instructions</label>
          {:else if s.k === 'zones'}
            <p class="f-help">Bands along the top and bottom of every page, such as headers and footers, that never belong to a question.</p>
            <div class="f-seg" role="radiogroup" aria-label="Ignore zones">
              <button role="radio" aria-checked={zones === 'auto'} onclick={() => (zones = 'auto')}>Auto</button>
              <button role="radio" aria-checked={zones === 'manual'} onclick={() => (zones = 'manual')}>Manual</button>
            </div>
            <div class="pair">
              <label class="f-field">
                <span class="f-label">Top band</span>
                <span class="unit"><input class="f-input" type="number" min="0" max="30" step="0.5" bind:value={top} disabled={zones === 'auto'} /><span>%</span></span>
              </label>
              <label class="f-field">
                <span class="f-label">Bottom band</span>
                <span class="unit"><input class="f-input" type="number" min="0" max="30" step="0.5" bind:value={bottom} disabled={zones === 'auto'} /><span>%</span></span>
              </label>
            </div>
            <p class="f-help">Or drag the bands on the preview.</p>
          {:else if s.k === 'end'}
            <p class="f-help">Text that marks where the last question ends. Everything after it is left out.</p>
            <div class="f-seg" role="radiogroup" aria-label="End marker">
              <button role="radio" aria-checked={end === 'auto'} onclick={() => (end = 'auto')}>Auto</button>
              <button role="radio" aria-checked={end === 'manual'} onclick={() => (end = 'manual')}>Manual</button>
              <button role="radio" aria-checked={end === 'none'} onclick={() => (end = 'none')}>None</button>
            </div>
            {#if end === 'manual'}
              <label class="f-field">
                <span class="f-label">End marker text</span>
                <input class="f-input" value="End of paper" />
              </label>
            {/if}
          {/if}
        </div>
      {/if}
    </section>
  {/each}
</div>

<style>
  .fields {
    display: flex;
    flex-direction: column;
  }
  .sec {
    border-bottom: 1px solid var(--line);
  }
  h3 {
    margin: 0;
  }
  .shead {
    display: grid;
    grid-template-columns: minmax(0, auto) minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 52px;
    padding: 0 20px;
    border: 0;
    background: transparent;
    color: var(--ink);
    text-align: left;
    cursor: pointer;
    transition: background-color var(--fast);
  }
  .shead:hover {
    background: color-mix(in srgb, var(--sunken) 60%, transparent);
  }
  .shead :global(.icon) {
    grid-column: 3;
    color: var(--muted);
    transition: transform var(--base) var(--ease-out);
  }
  .shead[aria-expanded='true'] :global(.icon) {
    transform: rotate(180deg);
  }
  .stitle {
    font: 500 15px/1.3 var(--font-ui);
  }
  .ssum {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: right;
    color: var(--muted);
    font: 13px/1.3 var(--font-ui);
  }
  .sbody {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 4px 20px 24px;
  }
  .pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .unit {
    position: relative;
    display: block;
  }
  .unit span {
    position: absolute;
    right: 12px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--muted);
    font-size: 14px;
    pointer-events: none;
  }
  .unit input {
    padding-right: 32px;
  }
  .adv summary {
    width: fit-content;
    font: 500 13px/32px var(--font-ui);
    color: var(--muted);
    cursor: pointer;
    border-radius: var(--radius-xs);
  }
  .adv summary:hover {
    color: var(--ink);
  }
  .adv[open] summary {
    margin-bottom: 8px;
  }
</style>
