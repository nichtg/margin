<script lang="ts">
  import type { RuleSet } from '../../engine';
  import { ruleSetDetails } from './summaries';

  interface Props {
    ruleSet: RuleSet;
  }

  let { ruleSet }: Props = $props();

  const rows = $derived(ruleSetDetails(ruleSet));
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
