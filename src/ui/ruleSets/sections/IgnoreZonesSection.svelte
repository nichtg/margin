<script lang="ts">
  import { RadioGroup } from 'bits-ui';
  import { manualFromAuto } from '../preview';
  import FieldError from './FieldError.svelte';
  import { errorFor, type SectionProps } from './types';

  let { ruleSet = $bindable(), errors, sample }: SectionProps = $props();

  const zones = $derived(ruleSet.ignoreZones);

  // Manual bands start where Auto put its zones on the preview.
  function setMode(mode: string) {
    if (mode === ruleSet.ignoreZones.mode) return;
    const auto = sample.plan?.ignoreZones.mode === 'auto' ? sample.plan : null;
    ruleSet.ignoreZones = mode === 'auto' ? { mode: 'auto' } : manualFromAuto(auto, sample.heights);
  }

  function setBand(edge: 'top' | 'bottom', percent: number) {
    if (ruleSet.ignoreZones.mode !== 'manual') return;
    ruleSet.ignoreZones[edge] = Number.isFinite(percent) ? percent / 100 : 0;
  }

  const percent = (fraction: number) => Math.round(fraction * 1000) / 10;
</script>

<p class="f-help">Bands along the top and bottom of every page, such as headers and footers, that never belong to a question.</p>
<RadioGroup.Root class="f-seg" orientation="horizontal" aria-label="Ignore zones mode" value={zones.mode} onValueChange={setMode}>
  <RadioGroup.Item value="auto">Auto</RadioGroup.Item>
  <RadioGroup.Item value="manual">Manual</RadioGroup.Item>
</RadioGroup.Root>
{#if zones.mode === 'manual'}
  <div class="pair">
    <label class="f-field">
      <span class="f-label">Top band</span>
      <span class="unit">
        <input class="f-input" type="number" min="0" max="90" step="0.5" value={percent(zones.top)} oninput={(e) => setBand('top', e.currentTarget.valueAsNumber)} />
        <span aria-hidden="true">%</span>
      </span>
    </label>
    <label class="f-field">
      <span class="f-label">Bottom band</span>
      <span class="unit">
        <input class="f-input" type="number" min="0" max="90" step="0.5" value={percent(zones.bottom)} oninput={(e) => setBand('bottom', e.currentTarget.valueAsNumber)} />
        <span aria-hidden="true">%</span>
      </span>
    </label>
  </div>
  <p class="f-help">Or drag the bands on the preview. Manual replaces Auto completely.</p>
{:else}
  <p class="f-help">Margin finds repeated headers and footers on each paper. Choose Manual to drag the bands on the preview.</p>
{/if}
<FieldError message={errorFor(errors, 'ignoreZones')} />

<style>
  .pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .unit {
    position: relative;
    display: block;
  }
  .unit span {
    position: absolute;
    right: 12px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--muted);
    font-size: 14px;
    pointer-events: none;
  }
  .unit input {
    padding-right: 32px;
  }
</style>
