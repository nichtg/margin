<script lang="ts">
  // PROTOTYPE, throwaway: three ways to choose and edit a rule set before dropping PDFs (?flow=A|B|C).
  // A: a set-up card with numbered steps. B: a drop page with a chip above it. C: today's layout, editor beside the drop zone.
  import Icon from './Icon.svelte';
  import BatchPanel from './BatchPanel.svelte';
  import RuleFields from './RuleFields.svelte';
  import RuleSetChip from './RuleSetChip.svelte';

  interface Props {
    flow: 'A' | 'B' | 'C';
    menu?: boolean;
    ondrop: () => void;
    onedit: () => void;
  }
  let { flow, menu = $bindable(false), ondrop, onedit }: Props = $props();

  // Drag-over shows a solid accent border. ?over=1 holds that state for screenshots.
  let over = $state(new URLSearchParams(location.search).get('over') === '1');
  function dragging(e: DragEvent) {
    e.preventDefault();
    over = true;
  }
  function dropped(e: DragEvent) {
    e.preventDefault();
    over = false;
    ondrop();
  }
</script>

{#snippet drop(size: 'roomy' | 'compact')}
  <!-- The whole zone takes a click or a drop; the button inside is the keyboard and screen reader way in. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    class="drop {size}"
    class:over
    onclick={(e) => !(e.target as HTMLElement).closest('button') && ondrop()}
    ondragenter={dragging}
    ondragover={dragging}
    ondragleave={() => (over = false)}
    ondrop={dropped}
  >
    <span class="sheets" aria-hidden="true">
      <span class="s s1"></span><span class="s s2"></span><span class="s s3"></span>
    </span>
    <span class="big">{over ? 'Drop to start' : 'Drop PDFs here'}</span>
    <span class="or" aria-hidden="true">or</span>
    <button class="btn ghost small" onclick={ondrop}><Icon name="file-plus" size={16} />Choose files</button>
    <span class="hint">PDFs only · up to 100 at once</span>
  </div>
  <div class="choose-wrap">
    <button class="btn choose" onclick={ondrop}><Icon name="file-plus" size={20} />Choose PDFs</button>
    <p class="choose-hint">Up to 100 at once, from Files or your downloads</p>
  </div>
{/snippet}

{#snippet noEdit()}
  <p class="no-edit"><Icon name="monitor" size={16} />Editing rule sets needs a larger screen</p>
{/snippet}

{#if flow === 'A'}
  <main class="a">
    <h1 class="a-title">Make worksheets</h1>
    <ol class="card">
      <li class="step">
        <span class="num" aria-hidden="true">1</span>
        <div class="sbody">
          <div class="shead">
            <h2>Rule set</h2>
            <!-- Edit lives in the menu only (Q32), so each flow has one way in. -->
            <RuleSetChip kind="change" bind:open={menu} {onedit} />
          </div>
          <p class="rs-name">NUS Past Year (Question N)</p>
          <p class="rs-sum">
            Finds “Question 3.” or “Q3.” at the start of a line.<br />Splits (a) and (i) sub-parts, and skips headers and footers.
          </p>
          {@render noEdit()}
        </div>
      </li>
      <li class="step">
        <span class="num" aria-hidden="true">2</span>
        <div class="sbody">
          <h2 class="shead">Working space</h2>
          <BatchPanel />
        </div>
      </li>
      <li class="step">
        <span class="num" aria-hidden="true">3</span>
        <div class="sbody">
          <h2 class="shead"><span class="wide-only">Drop PDFs</span><span class="phone-only">Add PDFs</span></h2>
          {@render drop('compact')}
          <p class="quiet"><Icon name="lock" size={14} />Your PDFs are never sent to us.</p>
        </div>
      </li>
    </ol>
  </main>
{:else if flow === 'B'}
  <main class="b">
    <div class="intro">
      <h1><span class="wide-only">Drop in your papers</span><span class="phone-only">Add your papers</span></h1>
      <p class="muted">Margin adds working space under every question. You can adjust any worksheet in the editor before you download it.</p>
    </div>
    <div class="rsline">
      <span class="muted using">Using</span>
      <RuleSetChip kind="big" bind:open={menu} {onedit} />
    </div>
    {@render noEdit()}
    {@render drop('roomy')}
    <p class="private"><Icon name="lock" size={16} />Your PDFs are never sent to us.</p>
  </main>
{:else}
  <main class="c">
    <aside class="cside" aria-label="Rule set">
      <div class="cside-head">
        <span class="label">Rule set</span>
        <RuleSetChip kind="big" bind:open={menu} {onedit} />
        {@render noEdit()}
      </div>
      <div class="cfields">
        <RuleFields initiallyOpen={['labels']} omit={['name', 'defaults']} />
      </div>
    </aside>
    <div class="cmain">
      <div class="intro">
        <h1><span class="wide-only">Drop in your papers</span><span class="phone-only">Add your papers</span></h1>
        <p class="muted">Margin finds each question with your rule set and adds working space under it.</p>
      </div>
      {@render drop('roomy')}
      <div class="cbatch">
        <BatchPanel showFront={false} />
      </div>
      <p class="private"><Icon name="lock" size={16} />Your PDFs are never sent to us.</p>
    </div>
  </main>
{/if}

<style>
  main {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }
  h1 {
    font: 500 36px/1.15 var(--font-display);
    letter-spacing: -0.01em;
    margin: 0;
  }
  .muted {
    color: var(--muted);
  }
  .no-edit {
    display: none;
  }

  /* Drop zone. */
  /* The dashed border uses --control, 3:1 on the surface; drag-over turns it solid. */
  .drop {
    width: 100%;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    border: 2px dashed var(--control);
    border-radius: var(--radius-lg);
    background: var(--surface);
    color: var(--ink);
    cursor: pointer;
    font-family: var(--font-ui);
    box-shadow: var(--e1);
    transition:
      border-color var(--base),
      background-color var(--base),
      box-shadow var(--base);
  }
  .drop.roomy {
    width: min(40rem, 100%);
    padding: 56px 24px;
  }
  /* The compact zone is one row, illustration first, so the set-up card fits a laptop screen without losing it. */
  .drop.compact {
    display: grid;
    grid-template-columns: auto auto auto auto;
    grid-template-areas:
      'sheets big or btn'
      'sheets hint or btn';
    justify-content: center;
    align-items: center;
    column-gap: 20px;
    row-gap: 4px;
    padding: 20px 24px;
    border-radius: var(--radius);
    box-shadow: none;
    background: var(--raised);
  }
  .compact .sheets {
    grid-area: sheets;
  }
  .compact .big {
    grid-area: big;
    align-self: end;
  }
  .compact .hint {
    grid-area: hint;
    align-self: start;
  }
  .compact .or {
    grid-area: or;
  }
  .compact .btn {
    grid-area: btn;
    margin: 0;
  }
  .drop:hover {
    border-color: var(--ink);
    background: var(--raised);
    box-shadow: var(--e2);
  }
  .drop.over {
    border-style: solid;
    border-color: var(--accent);
    background: var(--paper);
    box-shadow:
      0 0 0 4px color-mix(in srgb, var(--accent) 12%, transparent),
      var(--e2);
  }
  .or {
    color: var(--muted);
    font-size: 13px;
    line-height: 1;
  }
  .drop .btn {
    margin: 2px 0 4px;
  }
  .choose-wrap,
  .phone-only {
    display: none;
  }
  .sheets {
    position: relative;
    width: 52px;
    height: 64px;
    margin-bottom: 16px;
  }
  .compact .sheets {
    width: 40px;
    height: 50px;
    margin: 0 8px 0 4px;
  }
  .s {
    position: absolute;
    inset: 0;
    background: var(--paper);
    border-radius: 4px;
    box-shadow: var(--e2), 0 0 0 1px rgb(60 45 20 / 0.06);
    transition: transform var(--base) var(--ease-out);
  }
  .s3 {
    background:
      repeating-linear-gradient(to bottom, var(--line-strong) 0 1px, transparent 1px 8px) 10px 14px / 32px 17px no-repeat,
      repeating-linear-gradient(to bottom, color-mix(in srgb, var(--accent) 18%, transparent) 0 1px, transparent 1px 6px) 10px 38px / 32px 13px no-repeat,
      var(--paper);
  }
  .s1 {
    transform: rotate(-8deg) translateX(-6px);
  }
  .s2 {
    transform: rotate(6deg) translateX(6px);
  }
  .drop:hover .s1,
  .drop.over .s1 {
    transform: rotate(-12deg) translate(-12px, 2px);
  }
  .drop:hover .s2,
  .drop.over .s2 {
    transform: rotate(10deg) translate(12px, 2px);
  }
  .drop:hover .s3,
  .drop.over .s3 {
    transform: translateY(-4px);
  }
  .big {
    font: 500 22px/1.2 var(--font-display);
  }
  .compact .big {
    font-size: 19px;
  }
  .hint {
    color: var(--muted);
    font-size: 13px;
  }
  .private {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    color: var(--muted);
    font-size: 14px;
    text-align: center;
  }
  .private :global(.icon),
  .quiet :global(.icon) {
    color: var(--ok);
  }

  /* A: set-up card. */
  .a {
    padding: 24px 24px 48px;
  }
  .a-title {
    text-align: center;
    margin-bottom: 16px;
  }
  .card {
    list-style: none;
    margin: 0 auto;
    padding: 0;
    width: min(42rem, 100%);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    box-shadow: var(--e3);
  }
  .step {
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr);
    gap: 16px;
    padding: 20px 28px;
  }
  .step + .step {
    border-top: 1px solid var(--line);
  }
  .num {
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--sunken);
    color: var(--ink);
    font: 600 14px/1 var(--font-ui);
    box-shadow: inset 0 0 0 1px var(--line);
  }
  .sbody {
    min-width: 0;
  }
  .shead {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 28px;
    margin: 0 0 12px;
    font: 600 15px/28px var(--font-ui);
  }
  .shead h2 {
    margin: 0;
    font: inherit;
  }
  .rs-name {
    margin: 0 0 4px;
    font: 500 20px/1.3 var(--font-display);
  }
  .rs-sum {
    margin: 0;
    font-size: 14px;
    line-height: 21px;
    color: var(--muted);
  }
  .quiet {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    margin: 12px 0 0;
    text-align: center;
    font-size: 13px;
    color: var(--muted);
  }

  /* B: drop page with a chip above. */
  /* B and C sit at the optical centre: the space above is a third of the space left over. */
  .b,
  .cmain {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
    padding: 8px 24px 24px;
  }
  .b::before,
  .b::after,
  .cmain::before,
  .cmain::after {
    content: '';
    flex: 2 1 0;
    margin: -12px 0;
  }
  .b::after,
  .cmain::after {
    flex-grow: 3.6;
  }
  .intro {
    text-align: center;
    max-width: 34rem;
  }
  .intro h1 {
    margin-bottom: 12px;
  }
  .intro p {
    font-size: 16px;
    line-height: 1.55;
    margin: 0;
  }
  .rsline {
    display: flex;
    align-items: center;
    gap: 10px;
    max-width: 100%;
  }
  .using {
    font-size: 14px;
  }

  /* C: today's layout, restyled. */
  .c {
    display: grid;
    grid-template-columns: 400px minmax(0, 1fr);
    overflow: hidden;
  }
  .cside {
    display: flex;
    flex-direction: column;
    min-height: 0;
    background: var(--surface);
    border-right: 1px solid var(--line);
  }
  .cside-head {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 20px 20px 16px;
    border-bottom: 1px solid var(--line);
  }
  .cfields {
    flex: 1;
    overflow: auto;
  }
  .cmain {
    overflow: auto;
  }
  .cbatch {
    width: min(40rem, 100%);
  }

  @media (max-width: 75rem) {
    .c {
      grid-template-columns: 340px minmax(0, 1fr);
    }
  }
  @media (max-width: 64rem) and (min-width: 40.01rem) {
    .a {
      padding-top: 24px;
    }
    .a-title {
      font-size: 30px;
      margin-bottom: 16px;
    }
    .step {
      padding: 20px 24px;
    }
  }

  /* Short screens: tighten the set-up card so the drop zone stays in view. */
  @media (max-height: 820px) and (min-width: 40.01rem) {
    .a {
      padding-top: 20px;
    }
    .a-title {
      font-size: 28px;
      margin-bottom: 14px;
    }
    .step {
      padding-block: 16px;
    }
    .drop.compact {
      padding-block: 16px;
    }
  }

  /* Phone: no rule set editing (it needs a larger screen), and everything stacks. */
  @media (max-width: 40rem) {
    h1 {
      font-size: 30px;
    }
    .wide-only {
      display: none;
    }
    .no-edit {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 8px 0 0;
      font-size: 13px;
      color: var(--muted);
    }
    .a {
      padding: 24px 12px 48px;
    }
    .step {
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
      padding: 20px 16px;
    }
    .num {
      display: none;
    }
    .drop,
    .drop.compact {
      display: none;
    }
    .choose-wrap {
      display: block;
      width: 100%;
    }
    .choose {
      display: flex;
      width: 100%;
      height: 48px;
      font-size: 16px;
    }
    .choose-hint {
      display: block;
      margin: 8px 0 0;
      text-align: center;
      font-size: 13px;
      color: var(--muted);
    }
    .phone-only {
      display: inline;
    }
    .private {
      display: block;
    }
    .private :global(.icon) {
      display: inline-block;
      vertical-align: -3px;
      margin-right: 6px;
    }
    .rsline {
      flex-wrap: wrap;
      justify-content: center;
      width: 100%;
    }
    .b .no-edit {
      margin-top: -16px;
    }
    .c {
      display: flex;
      flex-direction: column;
      overflow: auto;
    }
    .cside {
      border-right: 0;
      border-bottom: 1px solid var(--line);
    }
    .cside-head {
      padding-bottom: 28px;
    }
    .cfields {
      display: none;
    }
  }
</style>
