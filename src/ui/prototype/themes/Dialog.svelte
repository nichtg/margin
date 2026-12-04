<script lang="ts">
  // PROTOTYPE, throwaway: a small confirm dialog. Focus stays inside; Escape and the scrim cancel; Cancel gets focus first, so Enter never discards work.
  import { fade, scale } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { ms } from './reveal';
  import { trap } from './trap';

  interface Props {
    title: string;
    body: string;
    confirm: string;
    onconfirm: () => void;
    oncancel: () => void;
  }
  let { title, body, confirm, onconfirm, oncancel }: Props = $props();
  const uid = $props.id();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="scrim" onclick={oncancel} transition:fade={{ duration: ms(180) }}></div>
<div class="center">
  <div
    class="dialog"
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="{uid}-t"
    aria-describedby="{uid}-b"
    tabindex="-1"
    use:trap={oncancel}
    transition:scale={{ start: 0.96, duration: ms(200), easing: cubicOut }}
  >
    <h2 id="{uid}-t">{title}</h2>
    <p id="{uid}-b">{body}</p>
    <div class="acts">
      <button class="btn ghost" onclick={oncancel} data-autofocus="true">Cancel</button>
      <button class="btn" onclick={onconfirm}>{confirm}</button>
    </div>
  </div>
</div>

<style>
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 70;
    background: rgb(35 32 27 / 0.36);
  }
  .center {
    position: fixed;
    inset: 0;
    z-index: 71;
    display: grid;
    place-items: center;
    padding: 16px;
    pointer-events: none;
  }
  .dialog {
    pointer-events: auto;
    width: min(28rem, 100%);
    padding: 28px 28px 24px;
    box-sizing: border-box;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    box-shadow: var(--e3);
  }
  .dialog:focus {
    outline: none;
  }
  h2 {
    margin: 0 0 10px;
    font: 500 22px/1.3 var(--font-display);
    text-wrap: balance;
  }
  p {
    margin: 0 0 24px;
    font-size: 15px;
    line-height: 1.55;
    color: var(--muted);
  }
  .acts {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  /* Phones: full-width buttons, the main action on top where the thumb is. */
  @media (max-width: 40rem) {
    .dialog {
      padding: 24px 20px 20px;
    }
    .acts {
      flex-direction: column-reverse;
    }
    .acts .btn {
      width: 100%;
      height: 48px;
    }
  }
</style>
