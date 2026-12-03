<script lang="ts">
  import type { Plan } from '../../../engine';
  import { manualFromAuto } from '../preview';
  import SamplePreview from '../SamplePreview.svelte';
  import Problem from './Problem.svelte';
  import { problemFor, type SectionProps } from './types';

  let { ruleSet = $bindable(), problems }: SectionProps = $props();

  /** The sample's latest Plan, so Manual bands can start where Auto put its zones. */
  let sample = $state.raw<{ plan: Plan | null; heights: number[] }>({ plan: null, heights: [] });
  // Typed End Marker text survives trying other modes while editing.
  // svelte-ignore state_referenced_locally
  let endText = $state(ruleSet.endMarker.mode === 'manual' ? ruleSet.endMarker.text : '');

  const zones = $derived(ruleSet.ignoreZones);

  function setZoneMode(mode: 'auto' | 'manual') {
    if (mode === ruleSet.ignoreZones.mode) return;
    const auto = sample.plan?.ignoreZones.mode === 'auto' ? sample.plan : null;
    ruleSet.ignoreZones = mode === 'auto' ? { mode: 'auto' } : manualFromAuto(auto, sample.heights);
  }

  function setBand(edge: 'top' | 'bottom', percent: number) {
    if (ruleSet.ignoreZones.mode !== 'manual') return;
    ruleSet.ignoreZones[edge] = Number.isFinite(percent) ? percent / 100 : 0;
  }

  function setEndMode(mode: 'auto' | 'manual' | 'none') {
    ruleSet.endMarker = mode === 'manual' ? { mode, text: endText } : { mode };
  }

  function setEndText(text: string) {
    endText = text;
    if (ruleSet.endMarker.mode === 'manual') ruleSet.endMarker.text = text;
  }

  const percent = (fraction: number) => Math.round(fraction * 1000) / 10;
</script>

<fieldset>
  <legend>Ignore Zones</legend>
  <small>Bands along the top and bottom of every page, such as headers and footers, that never belong to a Question.</small>
  <label class="inline">
    <input type="radio" name="ignore-zones-mode" checked={zones.mode === 'auto'} onchange={() => setZoneMode('auto')} />
    Auto (find repeated headers and footers)
  </label>
  <label class="inline">
    <input type="radio" name="ignore-zones-mode" checked={zones.mode === 'manual'} onchange={() => setZoneMode('manual')} />
    Manual
  </label>
  {#if zones.mode === 'manual'}
    <small>Drag the bands on the preview below, or type how far each reaches in from its edge. Manual replaces Auto completely.</small>
    <div class="bands">
      <label class="inline">
        Top band (% of page)
        <input type="number" min="0" max="90" step="0.5" value={percent(zones.top)} oninput={(e) => setBand('top', e.currentTarget.valueAsNumber)} />
      </label>
      <label class="inline">
        Bottom band (% of page)
        <input type="number" min="0" max="90" step="0.5" value={percent(zones.bottom)} oninput={(e) => setBand('bottom', e.currentTarget.valueAsNumber)} />
      </label>
    </div>
  {/if}
  <Problem message={problemFor(problems, 'ignoreZones')} />
</fieldset>

<fieldset>
  <legend>End Marker</legend>
  <small>Text that marks where the last Question ends; everything after it is left out.</small>
  <label class="inline">
    <input type="radio" name="end-marker-mode" checked={ruleSet.endMarker.mode === 'auto'} onchange={() => setEndMode('auto')} />
    Auto ("END OF PAPER", "Answers", …)
  </label>
  <label class="inline">
    <input type="radio" name="end-marker-mode" checked={ruleSet.endMarker.mode === 'manual'} onchange={() => setEndMode('manual')} />
    Manual
  </label>
  <label class="inline">
    <input type="radio" name="end-marker-mode" checked={ruleSet.endMarker.mode === 'none'} onchange={() => setEndMode('none')} />
    None
  </label>
  {#if ruleSet.endMarker.mode === 'manual'}
    <label>
      End Marker text
      <input value={endText} placeholder="END OF PAPER" oninput={(e) => setEndText(e.currentTarget.value)} />
      <small>Matches a line holding just these words; case and punctuation are ignored.</small>
    </label>
    <Problem message={problemFor(problems, 'endMarker.text')} />
  {/if}
</fieldset>

<SamplePreview bind:ruleSet {problems} onplan={(plan, heights) => (sample = { plan, heights })} />

<style>
  .bands {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1rem;
  }
</style>
