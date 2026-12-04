<script lang="ts">
  import { AlertDialog } from 'bits-ui';

  interface Props {
    title: string;
    body: string;
    confirm: string;
    danger?: boolean;
    onconfirm: () => void;
    oncancel: () => void;
  }

  let { title, body, confirm, danger = false, onconfirm, oncancel }: Props = $props();
  let cancelButton = $state<HTMLButtonElement | null>(null);
  // The confirm button also closes the dialog, which must not count as cancelling.
  let confirmed = false;
</script>

<!-- Open while it is rendered; Escape and Cancel both cancel. Cancel takes focus first, so Enter never discards work. -->
<AlertDialog.Root open={true} onOpenChange={(open) => !open && !confirmed && oncancel()}>
  <AlertDialog.Portal>
    <AlertDialog.Overlay class="scrim" />
    <AlertDialog.Content class="dialog" onOpenAutoFocus={(e) => (e.preventDefault(), cancelButton?.focus())}>
      <AlertDialog.Title class="dialog-title">{title}</AlertDialog.Title>
      <AlertDialog.Description class="dialog-body">{body}</AlertDialog.Description>
      <div class="dialog-acts">
        <AlertDialog.Cancel bind:ref={cancelButton}>Cancel</AlertDialog.Cancel>
        <AlertDialog.Action class={danger ? 'btn danger' : 'btn'} onclick={() => ((confirmed = true), onconfirm())}>{confirm}</AlertDialog.Action>
      </div>
    </AlertDialog.Content>
  </AlertDialog.Portal>
</AlertDialog.Root>
