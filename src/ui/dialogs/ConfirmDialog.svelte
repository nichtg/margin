<script lang="ts">
  import { AlertDialog } from 'bits-ui';

  interface Props {
    title: string;
    body: string | readonly string[];
    confirm: string;
    cancel?: string;
    danger?: boolean;
    plain?: boolean;
    onconfirm: () => void;
    oncancel: () => void;
  }

  let { title, body, confirm, cancel = 'Cancel', danger = false, plain = false, onconfirm, oncancel }: Props = $props();
  let cancelButton = $state<HTMLButtonElement | null>(null);
  let confirmed = false;
</script>

<AlertDialog.Root open={true} onOpenChange={(open) => !open && !confirmed && oncancel()}>
  <AlertDialog.Portal>
    <AlertDialog.Overlay class="scrim" />
    <AlertDialog.Content class="dialog" onOpenAutoFocus={(e) => (e.preventDefault(), cancelButton?.focus())}>
      <AlertDialog.Title class="dialog-title">{title}</AlertDialog.Title>
      <AlertDialog.Description class="dialog-body">
        {#each typeof body === 'string' ? [body] : body as paragraph (paragraph)}
          <p>{paragraph}</p>
        {/each}
      </AlertDialog.Description>
      <div class="dialog-acts">
        <AlertDialog.Cancel bind:ref={cancelButton}>{cancel}</AlertDialog.Cancel>
        <AlertDialog.Action class={danger ? 'danger' : plain ? undefined : 'btn'} onclick={() => ((confirmed = true), onconfirm())}>{confirm}</AlertDialog.Action>
      </div>
    </AlertDialog.Content>
  </AlertDialog.Portal>
</AlertDialog.Root>
