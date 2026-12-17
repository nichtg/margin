<script lang="ts">
  import { tick, untrack } from 'svelte';
  import type { RuleSet } from '../../engine';
  import type { RuleSetError } from '../../ruleSets/validate';
  import type { EditingKind, FieldToFix } from '../../workspace';
  import Icon from '../Icon.svelte';
  import NameFields from './NameFields.svelte';
  import { editorSections } from './sections';
  import type { SampleRun } from './sections/types';
  import { sectionFor, sectionSummary, type FieldPlace, type SectionKey } from './summaries';

  interface Props {
    ruleSet: RuleSet;
    kind: EditingKind;
    errors: RuleSetError[];
    sample: SampleRun;
    fix?: FieldToFix | null;
    onleave?: (place: FieldPlace) => void;
  }

  let { ruleSet = $bindable(), kind, errors, sample, fix = null, onleave }: Props = $props();
  let fields = $state<HTMLElement>();

  const OPEN_FIRST: Record<EditingKind, SectionKey[]> = { own: ['parts', 'defaults'], copy: [], new: ['labels'] };
  const broken = $derived(new Set(errors.map((e) => sectionFor(e.field))));
  const firstToFix = $derived(editorSections.find((s) => broken.has(s.key))?.key);

  // svelte-ignore state_referenced_locally
  let opened = $state<SectionKey[]>(firstToFix ? [firstToFix] : OPEN_FIRST[kind]);
  const toggle = (key: SectionKey) => (opened = opened.includes(key) ? opened.filter((k) => k !== key) : [...opened, key]);

  const openSection = (key: SectionKey) => {
    if (!opened.includes(key)) opened = [...opened, key];
  };

  async function reveal(key: SectionKey | undefined, field: HTMLElement | null | undefined) {
    if (key) openSection(key);
    const disclosure = field?.closest('details');
    if (disclosure) disclosure.open = true;
    await tick();
    field?.scrollIntoView({ block: 'center' });
    field?.focus();
  }

  export const showField = (key: SectionKey, fieldId: string) => reveal(key, document.getElementById(fieldId));

  $effect(() => {
    const key = firstToFix;
    if (key) untrack(() => openSection(key));
  });

  $effect(() => {
    const target = fix;
    if (target) untrack(() => showFix(target.field));
  });

  const showFix = (field: string) => reveal(sectionFor(field), fields?.querySelector<HTMLElement>(`[data-field="${field}"]`));

  function leave(event: FocusEvent) {
    const place = (event.target as Element).closest<HTMLElement>('[data-place]')?.dataset.place;
    if (place) onleave?.(place as FieldPlace);
  }
</script>

<div class="fields" bind:this={fields} onfocusout={leave}>
  <NameFields bind:ruleSet {errors} />
  {#each editorSections as section (section.key)}
    {@const open = opened.includes(section.key)}
    {@const Section = section.component}
    <section class="sec">
      <h2>
        <button type="button" class="shead" aria-expanded={open} aria-controls="section-{section.key}" onclick={() => toggle(section.key)}>
          <span class="stitle">{section.title}</span>
          {#if broken.has(section.key)}
            <span class="ssum bad">Needs a fix</span>
          {:else if !open}
            <span class="ssum">{sectionSummary(section.key, ruleSet)}</span>
          {/if}
          <Icon name="chevron-down" size={16} />
        </button>
      </h2>
      <div class="sbody" id="section-{section.key}" data-place={section.key} role="group" aria-label={section.title} hidden={!open}>
        <Section bind:ruleSet {errors} {sample} />
      </div>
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
  h2 {
    margin: 0;
    font: inherit;
  }
  .shead {
    display: grid;
    grid-template-columns: minmax(0, auto) minmax(0, 1fr) auto;
    align-items: center;
    justify-content: stretch;
    gap: 12px;
    width: 100%;
    min-height: 52px;
    padding: 0 20px;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    text-align: left;
    white-space: normal;
  }
  .shead:focus-visible {
    outline-offset: -2px;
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
    font: 400 13px/1.3 var(--font-ui);
  }
  .ssum.bad {
    color: var(--danger);
  }
  .sbody {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-half) 20px var(--space-3);
  }
  .sbody[hidden] {
    display: none;
  }
  @media (hover: hover) {
    .shead:hover:not(:disabled) {
      background: color-mix(in srgb, var(--sunken) 60%, transparent);
      border: 0;
      box-shadow: none;
      transform: none;
    }
  }
  .shead:active {
    box-shadow: none;
  }
</style>
