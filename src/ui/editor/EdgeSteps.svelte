<script lang="ts">
  import type { Edge, StepDirection } from '../../engine/boundaries';
  import Icon from '../Icon.svelte';

  interface Props {
    name: string;
    disabled: boolean;
    canStep: (edge: Edge, direction: StepDirection) => boolean;
    onstep: (edge: Edge, direction: StepDirection) => void;
  }

  let { name, disabled, canStep, onstep }: Props = $props();

  const uid = $props.id();
  const EDGES = [
    { edge: 'start', label: 'Starts' },
    { edge: 'end', label: 'Ends' },
  ] as const;
  const DIRECTIONS = [
    { direction: 'earlier', label: 'Earlier', icon: 'arrow-up' },
    { direction: 'later', label: 'Later', icon: 'arrow-down' },
  ] as const;
</script>

<div class="steps" role="group" aria-labelledby="{uid}-title">
  <p class="title" id="{uid}-title">Move where {name} starts or ends<span class="help">Each tap moves the edge one block.</span></p>
  {#each EDGES as { edge, label } (edge)}
    <div class="edge" role="group" aria-label="{name} {label.toLowerCase()}">
      <span aria-hidden="true">{label}</span>
      {#each DIRECTIONS as { direction, label: move, icon } (direction)}
        <button type="button" disabled={disabled || !canStep(edge, direction)} onclick={() => onstep(edge, direction)}>
          <Icon name={icon} size={16} /><span>{move}</span>
        </button>
      {/each}
    </div>
  {/each}
</div>

<style>
  .steps {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .title {
    margin: 0;
    font: 600 14px/1.3 var(--font-ui);
  }
  .help {
    display: block;
    font-weight: 400;
    font-size: 13px;
    color: var(--muted);
  }
  .edge {
    display: grid;
    grid-template-columns: 4.2em 1fr 1fr;
    align-items: center;
    gap: 6px;
    font-size: 14px;
  }
  .edge button {
    gap: 6px;
    min-height: 44px;
    padding: 0 6px;
    box-shadow: none;
    font-size: 13.5px;
  }
</style>
