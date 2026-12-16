import { describe, expect, it } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import BatchSettings from '../../src/ui/BatchSettings.svelte';
import SettingsGroup from '../../src/ui/workspace/SettingsGroup.svelte';
import DefaultsSection from '../../src/ui/ruleSets/sections/DefaultsSection.svelte';
import { editorSections } from '../../src/ui/ruleSets/sections';
import type { RuleSet, WorksheetOptions } from '../../src/engine';
import { questionNRuleSet } from '../support/ruleSets';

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

const WORKING_SPACE_SETTING = 'Space under each question or sub-part ¼ page ½ page 1 page 2 pages';

describe('the batch settings', () => {
  it('offers every working space amount in size order, every style, and the cover page switch', () => {
    const text = visibleText(render(BatchSettings, { props: { options, onchange: noop } }).body);
    expect(text).toContain(WORKING_SPACE_SETTING);
    for (const choice of ['Style', 'Blank', 'Lined', 'Grid', 'Keep the cover page', 'Cover and instructions stay at the start']) expect(text).toContain(choice);
    expect(text).not.toMatch(/Full|Own page/);
  });

  it('shows the settings it is given', () => {
    const given: WorksheetOptions = { workingSpace: 'page', workingSpaceStyle: 'grid', keepFrontMatter: false };
    expect(chosen(render(BatchSettings, { props: { options: given, onchange: noop } }).body)).toEqual({
      checked: ['1 page', 'Grid'],
      switches: [false],
    });
    expect(chosen(render(BatchSettings, { props: { options: { ...given, workingSpace: 'full' }, onchange: noop } }).body).checked).toEqual(['2 pages', 'Grid']);
  });
});

const ruleSet = createRawSnippet(() => ({ render: () => '<button type="button">Rule set Question N</button>' }));

describe('the batch settings group in the right panel', () => {
  const group = (worksheets: number, rebuilding: number) =>
    visibleText(render(SettingsGroup, { props: { options, worksheets, rebuilding, onchange: noop, ruleSet } }).body);

  it('is called Batch settings and holds the same controls as the setup card, the rule set first', () => {
    expect(group(3, 0)).toMatch(/^Batch settings .*Rule set Question N .*Space under each question .*Style .*Keep the cover page/);
    expect(group(3, 0)).toContain(WORKING_SPACE_SETTING);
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

describe('the worksheet defaults in the rule set editor', () => {
  const defaults = (given: RuleSet['defaults']) =>
    render(DefaultsSection, { props: { ruleSet: { ...questionNRuleSet, defaults: given }, errors: [], sample: { plan: null, heights: [] } } }).body;

  it('is the last section, called Worksheet defaults', () => {
    expect(editorSections.at(-1)).toMatchObject({ key: 'defaults', title: 'Worksheet defaults' });
  });

  it('holds the setup card\'s working space keys and cover page switch, without a style', () => {
    const text = visibleText(defaults({ workingSpace: 'half', keepFrontMatter: true }));
    expect(text).toContain(WORKING_SPACE_SETTING);
    expect(text).toContain('Keep the cover page Cover and instructions stay at the start');
    expect(text).not.toMatch(/Style|Blank|Lined|Grid/);
  });

  it('shows a saved rule set\'s working space and cover page', () => {
    expect(chosen(defaults({ workingSpace: 'page', keepFrontMatter: false }))).toEqual({ checked: ['1 page'], switches: [false] });
    expect(chosen(defaults({ workingSpace: 'full', keepFrontMatter: true }))).toEqual({ checked: ['2 pages'], switches: [true] });
  });
});
