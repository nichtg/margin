import { describe, expect, it } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import BatchSettings from '../../src/ui/BatchSettings.svelte';
import SettingsGroup from '../../src/ui/workspace/SettingsGroup.svelte';
import type { WorksheetOptions } from '../../src/engine';

const visibleText = (html: string) =>
  html.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

function chosen(html: string) {
  const radios = [...html.matchAll(/<button[^>]*role="radio"[^>]*>(.*?)<\/button>/gs)];
  const checked = radios.filter((m) => /aria-checked="true"/.test(m[0])).map((m) => visibleText(m[1]));
  const switches = [...html.matchAll(/<button[^>]*role="switch"[^>]*>/g)].map((m) => /aria-checked="true"/.test(m[0]));
  return { checked, switches };
}

const options: WorksheetOptions = { workingSpace: 'half', workingSpaceStyle: 'blank', keepFrontMatter: true };
const noop = () => {};

describe('the batch settings', () => {
  it('offers every working space amount and style, and the cover page switch', () => {
    const text = visibleText(render(BatchSettings, { props: { options, onchange: noop } }).body);
    for (const choice of ['Space under each question', '¼ page', '½ page', 'Full', 'Own page', 'Style', 'Blank', 'Lined', 'Grid', 'Keep the cover page'])
      expect(text).toContain(choice);
    expect(text).not.toContain('1 page');
  });

  it('shows the settings it is given', () => {
    const given: WorksheetOptions = { workingSpace: 'page', workingSpaceStyle: 'grid', keepFrontMatter: false };
    expect(chosen(render(BatchSettings, { props: { options: given, onchange: noop } }).body)).toEqual({
      checked: ['Own page', 'Grid'],
      switches: [false],
    });
  });
});

const ruleSet = createRawSnippet(() => ({ render: () => '<button type="button">Rule set Question N</button>' }));

describe('the batch settings group in the right panel', () => {
  const group = (worksheets: number, rebuilding: number) =>
    visibleText(render(SettingsGroup, { props: { options, worksheets, rebuilding, onchange: noop, ruleSet } }).body);

  it('is called Batch settings and holds the same controls as the setup card, the rule set first', () => {
    expect(group(3, 0)).toMatch(/^Batch settings .*Rule set Question N .*Space under each question .*Style .*Keep the cover page/);
  });

  it('says the settings apply to every worksheet while nothing rebuilds', () => {
    expect(group(3, 0)).toContain('Applies to all 3 worksheets. Changing a setting rebuilds them.');
    expect(group(1, 0)).toContain('Applies to this worksheet. Changing a setting rebuilds it.');
  });

  it('says how many worksheets are rebuilding and that Download waits', () => {
    expect(group(3, 2)).toContain('Rebuilding 2 worksheets. Download waits for it.');
    expect(group(3, 1)).toContain('Rebuilding 1 worksheet. Download waits for it.');
  });
});
