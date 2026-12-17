<script lang="ts">
  import { plural, type PreviewPaper } from '../../workspace';
  import ConfirmDialog from '../dialogs/ConfirmDialog.svelte';

  interface Props {
    papers: PreviewPaper[];
    onsave: () => void;
    onkeepediting: () => void;
  }

  let { papers, onsave, onkeepediting }: Props = $props();

  const inBatch = $derived(papers.every((p) => p.id !== null));
  const title = $derived(`${plural(papers.length, 'paper', 'papers')}${inBatch ? ' in your batch' : ''} would find no questions`);
  const names = $derived(papers.map((p) => (p.id === null ? `${p.name} (preview only)` : p.name)).join(', '));
</script>

<ConfirmDialog
  {title}
  body={[names, 'You can still save. Those papers will need their questions marked in the question editor.']}
  cancel="Keep editing"
  confirm="Save anyway"
  onconfirm={onsave}
  oncancel={onkeepediting}
/>
