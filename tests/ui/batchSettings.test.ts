import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import BatchSettings from '../../src/ui/BatchSettings.svelte';
import type { WorksheetOptions } from '../../src/engine';

const visibleText = (html: string) =>
  html.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

/** Text of the selected option in each select, and whether each checkbox is ticked. */
function chosen(html: string) {
  const selected = [...html.matchAll(/<option[^>]*\bselected\b[^>]*>([^<]*)</g)].map((m) => m[1].trim());
  const checked = [...html.matchAll(/<input[^>]*type="checkbox"[^>]*>/g)].map((m) => /\bchecked\b/.test(m[0]));
  return { selected, checked };
}

describe('the Batch settings panel', () => {
  it('offers every Working Space amount and style', () => {
    const options: WorksheetOptions = { workingSpace: 'half', workingSpaceStyle: 'blank', keepFrontMatter: true };
    const text = visibleText(render(BatchSettings, { props: { options } }).body);
    for (const choice of ['Own page', '¼ page', '½ page', '1 page', 'Blank', 'Lined', 'Grid']) expect(text).toContain(choice);
  });

  it('shows the settings it is given', () => {
    const options: WorksheetOptions = { workingSpace: 'page', workingSpaceStyle: 'grid', keepFrontMatter: false };
    expect(chosen(render(BatchSettings, { props: { options } }).body)).toEqual({ selected: ['Own page', 'Grid'], checked: [false] });
  });
});
