<script lang="ts">
  import { Dialog } from 'bits-ui';
  import type { RuleSetLibrary } from '../../ruleSets/library';
  import type { Editing, RuleSetMenu } from '../../workspace';
  import RuleSetEditor from '../ruleSets/RuleSetEditor.svelte';

  interface Props {
    menu: RuleSetMenu;
    library: RuleSetLibrary;
    editing: Editing;
  }

  let { menu, library, editing }: Props = $props();

  const name = $derived(library.get(editing.id)?.ruleSet.name ?? 'Rule set');
</script>

<Dialog.Root open={true} onOpenChange={(open) => !open && menu.editorClosed(false)}>
  <Dialog.Portal>
    <Dialog.Overlay class="scrim" />
    <Dialog.Content class="dialog wide">
      <Dialog.Title class="dialog-title">Edit “{name}”</Dialog.Title>
      {#key editing.id}
        <RuleSetEditor {library} id={editing.id} onSaved={() => menu.editorClosed(true)} onCancel={() => menu.editorClosed(false)} />
      {/key}
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
