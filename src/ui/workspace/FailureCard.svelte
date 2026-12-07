<script lang="ts">
  import { FAILURES, type Failure, type FailureAction, type Row } from '../../workspace';
  import Icon, { type IconName } from '../Icon.svelte';
  import FileName from './FileName.svelte';
  import SourcePages from './SourcePages.svelte';

  interface Props {
    // A finished paper Margin couldn't make a Worksheet from.
    row: Row;
    ruleSetName: string;
    // How many papers in the batch are ready to download.
    readyCount: number;
    // What each next step does; a step with no handler is left out.
    on: Partial<Record<FailureAction, () => void>>;
  }

  let { row, ruleSetName, readyCount, on }: Props = $props();

  const failure = $derived(row.failure ?? 'unknown');
  const words = $derived(FAILURES[failure]);
  // Papers Margin can read show their pages beside the card, ready to be marked by hand.
  const readable = $derived(words.status === 'to-check');
  const pageCount = $derived(row.item?.plan?.pageCount ?? 0);
  const actions = $derived([words.primary, ...words.others].filter((a) => on[a.action]));

  const badges: Partial<Record<Failure, IconName>> = { unreadable: 'scan', 'no-questions': 'search', password: 'lock' };
  const actionIcons: Partial<Record<FailureAction, IconName>> = { mark: 'edit', replace: 'file-plus' };

  const others = $derived(readyCount === 1 ? 'the other paper is' : `the other ${readyCount} papers are`);
  const foot = $derived(readyCount === 0 ? '' : `${others} ready to download.`);
</script>

<div class="fail">
  <div class="card" role="region" aria-label="Couldn’t make a worksheet">
    <div class="art" aria-hidden="true">
      <span class="sheet back"></span>
      <span class="sheet front {failure}"></span>
      <span class="badge"><Icon name={badges[failure] ?? 'file-broken'} size={20} /></span>
    </div>
    <p class="file"><FileName name={row.name} /></p>
    <h2>{words.title}</h2>
    <p class="body">{words.body(ruleSetName)}</p>
    <div class="actions">
      {#each actions as action, i (action.action)}
        {@const icon = actionIcons[action.action]}
        <button type="button" class:btn={i === 0} onclick={on[action.action]}>
          {#if icon}<Icon name={icon} size={18} />{/if}{action.label}
        </button>
      {/each}
    </div>
    {#if readable && pageCount}
      <p class="foot">{pageCount} {pageCount === 1 ? 'page' : 'pages'}{foot ? ` · ${foot}` : ''}</p>
    {:else if foot}
      <p class="foot">{foot[0].toUpperCase()}{foot.slice(1)}</p>
    {/if}
  </div>
  <div class="side" role="group" aria-label="Pages of {row.name}">
    {#if readable}
      {#key row.source}
        <SourcePages source={row.source} />
      {/key}
    {:else}
      <div class="no-pages">
        <Icon name={failure === 'password' ? 'lock' : 'file-broken'} size={22} />
        <p>No preview: Margin can’t open this file.</p>
      </div>
    {/if}
  </div>
</div>

<style>
  /* The card beside the paper's pages; above them when the canvas is narrow. */
  .fail {
    display: grid;
    grid-template-columns: minmax(0, 32rem) minmax(0, 22rem);
    justify-content: center;
    align-items: start;
    gap: var(--space-4);
    padding: var(--space-3) 0 var(--space-6);
  }
  .card {
    padding: var(--space-5) var(--space-5) var(--space-3);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    box-shadow: var(--e2);
    text-align: center;
  }
  .art {
    position: relative;
    width: 76px;
    height: 88px;
    margin: 0 auto 20px;
  }
  .sheet {
    position: absolute;
    width: 56px;
    height: 72px;
    border-radius: var(--radius-xs);
    background: var(--paper);
    box-shadow:
      var(--e1),
      0 0 0 1px var(--line);
  }
  .back {
    left: 2px;
    top: 4px;
    transform: rotate(-7deg);
  }
  .front {
    left: 12px;
    top: 0;
    background:
      repeating-linear-gradient(to bottom, var(--line-strong) 0 2px, transparent 2px 8px) 10px 14px / 36px 34px no-repeat,
      var(--paper);
  }
  .front.unreadable {
    background:
      repeating-linear-gradient(to bottom, var(--muted) 0 2px, transparent 2px 8px) 10px 14px / 36px 34px no-repeat,
      var(--sunken);
    filter: blur(0.3px);
  }
  .front.password {
    background:
      repeating-linear-gradient(to bottom, var(--line) 0 2px, transparent 2px 8px) 10px 14px / 36px 34px no-repeat,
      var(--paper);
  }
  .front.damaged,
  .front.unknown,
  .front.not-pdf {
    clip-path: polygon(0 0, 100% 0, 100% 62%, 82% 70%, 64% 60%, 44% 72%, 24% 62%, 0 70%);
  }
  .badge {
    position: absolute;
    right: -4px;
    bottom: 0;
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--raised);
    color: var(--ink);
    box-shadow:
      var(--e2),
      0 0 0 1px var(--line);
  }
  .file {
    display: flex;
    justify-content: center;
    margin: 0 0 6px;
    font-size: 13px;
    color: var(--muted);
  }
  h2 {
    margin: 0 0 12px;
    font: 500 26px/1.2 var(--font-display);
    letter-spacing: -0.01em;
  }
  .body {
    margin: 0 auto var(--space-3);
    max-width: 26rem;
    font-size: 15px;
    line-height: 1.6;
  }
  /* Every card stacks its steps at one width, main step first. */
  .actions {
    display: grid;
    grid-template-columns: minmax(0, 18rem);
    justify-content: center;
    gap: var(--space-1);
  }
  .foot {
    margin: var(--space-3) calc(-1 * var(--space-5)) 0;
    padding: var(--space-2) var(--space-3) 0;
    border-top: 1px solid var(--line);
    font-size: 13px;
    color: var(--muted);
  }
  .side {
    min-width: 0;
  }
  .no-pages {
    display: grid;
    justify-items: center;
    gap: var(--space-1);
    padding: var(--space-6) var(--space-3);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    color: var(--muted);
    text-align: center;
    font-size: 14px;
  }
  .no-pages p {
    margin: 0;
  }
  @media (max-width: 64rem) {
    .fail {
      grid-template-columns: minmax(0, 32rem);
    }
  }
  @media (max-width: 40rem) {
    .card {
      padding: var(--space-4) 20px 20px;
    }
    .foot {
      margin: 20px -20px 0;
    }
    .actions {
      grid-template-columns: minmax(0, 1fr);
    }
    h2 {
      font-size: 23px;
    }
  }
</style>
