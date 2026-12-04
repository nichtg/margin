<script lang="ts">
  import type { WorksheetOptions } from '../../engine';
  import type { Row } from '../../workspace';
  import { rejectedReason } from '../review/review';
  import { workingSpaceAmounts, workingSpaceStyles } from '../workingSpaceChoices';

  interface Props {
    row: Row;
    // The settings the batch was built with.
    options: WorksheetOptions;
    // Why Download is off, or what it skips; shown here when the batch list is folded away.
    downloadNote: string | null;
  }

  let { row, options, downloadNote }: Props = $props();

  const plan = $derived(row.item?.plan ?? null);
  const amount = $derived(workingSpaceAmounts.find((a) => a.value === options.workingSpace)?.text ?? '');
  const style = $derived(workingSpaceStyles.find((s) => s.value === options.workingSpaceStyle)?.text.toLowerCase() ?? '');
</script>

<aside class="inspector" aria-label="Paper">
  <div class="band">
    <h2 class="band-title">{row.name}</h2>
  </div>
  <div class="group">
    <p class="note">{row.note}</p>
    {#if downloadNote}
      <p class="muted" id="download-why">{downloadNote}</p>
    {/if}
    {#each plan?.warnings ?? [] as warning, i (i)}
      <p class="callout">{warning.message}</p>
    {/each}
    {#if plan?.rejectedCandidates.length}
      <details>
        <summary>{plan.rejectedCandidates.length} label {plan.rejectedCandidates.length === 1 ? 'match' : 'matches'} not taken as questions</summary>
        <ul>
          {#each plan.rejectedCandidates as c, i (i)}
            <li>Page {c.page}: “{c.lineText}”, {rejectedReason(c.reason)}</li>
          {/each}
        </ul>
      </details>
    {/if}
  </div>
  <div class="group settings">
    <h3 class="label">Working space</h3>
    <p class="muted">{amount}, {style} · {options.keepFrontMatter ? 'cover page kept' : 'no cover page'}</p>
  </div>
</aside>

<style>
  .inspector {
    background: var(--surface);
    border-left: 1px solid var(--line);
    overflow: auto;
  }
  .band {
    display: flex;
    align-items: center;
    height: 52px;
    padding: 0 var(--space-2);
    border-bottom: 1px solid var(--line);
    margin-bottom: var(--space-2);
  }
  .band-title {
    margin: 0;
    font: 500 18px/1.2 var(--font-display);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .group {
    padding: 0 var(--space-2) var(--space-2);
    display: flex;
    flex-direction: column;
    gap: 12px;
    font-size: 14px;
  }
  .group p {
    margin: 0;
  }
  .note {
    font-weight: 500;
  }
  .muted {
    color: var(--muted);
  }
  .callout {
    padding: 12px;
    background: var(--warn-soft);
    color: var(--warn-ink);
    border-radius: var(--radius-sm);
    font-size: 13px;
    line-height: 20px;
  }
  details ul {
    margin: var(--space-1) 0 0;
    padding-left: var(--space-2);
    color: var(--ink-2);
  }
  .settings {
    border-top: 1px solid var(--line);
    padding-top: var(--space-2);
    gap: var(--space-half);
  }
  .settings h3 {
    margin: 0;
  }
</style>
