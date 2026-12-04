<script lang="ts">
  import type { RuleSet } from '../../engine';

  interface Props {
    ruleSet: RuleSet;
  }

  let { ruleSet }: Props = $props();

  const list = (items: string[]) => (items.length ? items.map((i) => (i ? `"${i}"` : '(nothing)')).join(', ') : 'none');
  const percent = (fraction: number) => `${Math.round(fraction * 1000) / 10}%`;

  const rows = $derived.by(() => {
    const label = ruleSet.questionLabel;
    const zones = ruleSet.ignoreZones;
    const end = ruleSet.endMarker;
    return [
      ['Label words', list(label.words)],
      ['Number style', label.numberStyle === 'roman' ? 'Roman numerals' : `"${label.numberStyle}"`],
      ['After the number', list(label.trailingPunctuation)],
      ['Letter suffix (7A)', label.allowLetterSuffix ? 'allowed' : 'not allowed'],
      ['Label position', label.startOfLineOnly ? 'start of a line only' : 'anywhere in a line'],
      ...(label.advancedPattern?.trim() ? [['Advanced pattern', label.advancedPattern]] : []),
      ['Sub-part styles', list(ruleSet.subPartStyles)],
      [
        'Ignore zones',
        zones.mode === 'auto' ? 'automatic' : `top ${percent(zones.top)}, bottom ${percent(zones.bottom)} of each page`,
      ],
      ['End marker', end.mode === 'auto' ? 'automatic' : end.mode === 'none' ? 'none' : `"${end.text}"`],
      [
        'Split into sub-parts',
        [ruleSet.splitPolicy.structured && 'structured questions', ruleSet.splitPolicy.mcq && 'multiple-choice questions']
          .filter(Boolean)
          .join(' and ') || 'never',
      ],
      ['Working space', ruleSet.defaults.workingSpace],
      ['Front matter', ruleSet.defaults.keepFrontMatter ? 'kept' : 'left out'],
    ] as [string, string][];
  });
</script>

<div class="summary">
  <h3>{ruleSet.name}</h3>
  {#if ruleSet.description}
    <p>{ruleSet.description}</p>
  {/if}
  <dl>
    {#each rows as [term, value] (term)}
      <dt>{term}</dt>
      <dd>{value}</dd>
    {/each}
  </dl>
</div>

<style>
  .summary h3 {
    margin: 0 0 var(--space-half);
  }
  .summary p {
    margin: 0 0 var(--space-1);
    color: var(--muted);
  }
  dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: var(--space-half) var(--space-2);
    margin: 0;
  }
  dt {
    font-weight: 600;
  }
  dd {
    margin: 0;
    overflow-wrap: anywhere;
  }
</style>
