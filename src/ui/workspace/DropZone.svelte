<script lang="ts">
  import Icon from '../Icon.svelte';
  import { takeFiles } from '../files';

  interface Props {
    onfiles: (files: File[]) => void;
  }

  let { onfiles }: Props = $props();

  let over = $state(false);
  let input: HTMLInputElement;

  function dragging(e: DragEvent) {
    e.preventDefault();
    over = true;
  }

  function dropped(e: DragEvent) {
    e.preventDefault();
    over = false;
    onfiles([...(e.dataTransfer?.files ?? [])]);
  }
</script>

<!-- The whole zone takes a click or a drop; the button inside is the keyboard and screen reader way in. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
  class="drop"
  class:over
  onclick={(e) => !(e.target as HTMLElement).closest('button') && input.click()}
  ondragenter={dragging}
  ondragover={dragging}
  ondragleave={() => (over = false)}
  ondrop={dropped}
>
  <span class="sheets" aria-hidden="true"><span class="s s1"></span><span class="s s2"></span><span class="s s3"></span></span>
  <span class="big">{over ? 'Drop to start' : 'Drop PDFs here'}</span>
  <span class="hint">PDFs only · up to 100 at once</span>
  <span class="or" aria-hidden="true">or</span>
  <button type="button" class="small choose" onclick={() => input.click()}><Icon name="file-plus" size={16} />Choose files</button>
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
<!-- Phones can't drag files in, so they get one big button instead of the drop area. -->
<div class="phone">
  <button type="button" class="btn phone-choose" onclick={() => input.click()}><Icon name="file-plus" size={20} />Choose PDFs</button>
  <p class="phone-hint">Up to 100 at once, from Files or your downloads</p>
</div>

<style>
  /* The dashed border uses --control, 3:1 on the surface; drag-over turns it solid. */
  .drop {
    display: grid;
    grid-template-columns: auto auto auto auto;
    grid-template-areas:
      'sheets big or btn'
      'sheets hint or btn';
    justify-content: center;
    align-items: center;
    column-gap: var(--space-2);
    row-gap: var(--space-half);
    padding: 20px var(--space-3);
    border: 2px dashed var(--control);
    border-radius: var(--radius);
    background: var(--raised);
    color: var(--ink);
    cursor: pointer;
    transition:
      border-color var(--base),
      background-color var(--base),
      box-shadow var(--base);
  }
  .drop.over {
    border-style: solid;
    border-color: var(--accent);
    background: var(--paper);
    box-shadow: var(--e2);
  }
  @media (hover: hover) {
    .drop:hover {
      border-color: var(--ink);
      box-shadow: var(--e2);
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
    grid-area: sheets;
    position: relative;
    width: 40px;
    height: 50px;
    margin: 0 var(--space-1) 0 var(--space-half);
  }
  .s {
    position: absolute;
    inset: 0;
    background: var(--paper);
    border-radius: var(--radius-xs);
    box-shadow:
      var(--e2),
      0 0 0 1px var(--line);
    transition: transform var(--base) var(--ease-out);
  }
  .s3 {
    background:
      repeating-linear-gradient(to bottom, var(--line-strong) 0 1px, transparent 1px 8px) 8px 10px / 24px 14px no-repeat,
      var(--paper);
  }
  .s1 {
    transform: rotate(-8deg) translateX(-6px);
  }
  .s2 {
    transform: rotate(6deg) translateX(6px);
  }
  .drop.over .s1 {
    transform: rotate(-12deg) translate(-12px, 2px);
  }
  .drop.over .s2 {
    transform: rotate(10deg) translate(12px, 2px);
  }
  .drop.over .s3 {
    transform: translateY(-4px);
  }
  .big {
    grid-area: big;
    align-self: end;
    font: 500 19px/1.2 var(--font-display);
  }
  .hint {
    grid-area: hint;
    align-self: start;
    color: var(--muted);
    font-size: 13px;
  }
  .or {
    grid-area: or;
    color: var(--muted);
    font-size: 13px;
  }
  .choose {
    grid-area: btn;
  }
  .phone {
    display: none;
  }
  @media (max-width: 40rem) {
    .drop {
      display: none;
    }
    .phone {
      display: block;
    }
    .phone-choose {
      display: flex;
      justify-content: center;
      width: 100%;
      height: 48px;
      font-size: 16px;
    }
    .phone-hint {
      margin: var(--space-1) 0 0;
      text-align: center;
      font-size: 13px;
      color: var(--muted);
    }
  }
</style>
