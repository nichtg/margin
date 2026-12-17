import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { RuleSet } from '../../src/engine';
import { starterRuleSets } from '../../src/ruleSets/starters';
import type { RuleSetError } from '../../src/ruleSets/validate';
import RuleFields from '../../src/ui/ruleSets/RuleFields.svelte';
import type { EditingKind } from '../../src/workspace';

const questionN = starterRuleSets[0];
const sample = { plan: null, heights: [] };

const settings = (errors: RuleSetError[] = [], ruleSet: RuleSet = structuredClone(questionN), kind: EditingKind = 'new') =>
  render(RuleFields, { props: { ruleSet, kind, errors, sample } }).body;

const sectionHeads = (html: string) =>
  [...html.matchAll(/(<button[^>]*class="shead[^>]*>).*?<span class="stitle[^"]*">(.*?)<\/span>/gs)].map(([, tag, title]) => ({
    title,
    open: tag.includes('aria-expanded="true"'),
  }));

describe('the Rule Set Editor settings column', () => {
  it('puts the name and description above the sections, with no Name section', () => {
    const html = settings();
    const firstSection = html.indexOf('class="shead');
    expect(html.indexOf('>Name<')).toBeGreaterThan(-1);
    expect(html.indexOf('>Name<')).toBeLessThan(firstSection);
    expect(html.indexOf('>Description')).toBeLessThan(firstSection);
    expect(sectionHeads(html).map((s) => s.title)).not.toContain('Name');
  });

  it('orders the sections labels, ignore zones, end marker, sub-parts, then the worksheet defaults', () => {
    expect(sectionHeads(settings()).map((s) => s.title)).toEqual(['Question labels', 'Ignore zones', 'End marker', 'Sub-parts', 'Worksheet defaults']);
  });

  it('opens only the question labels for a new rule set when nothing needs a fix, and sums up the closed sections', () => {
    const html = settings();
    expect(sectionHeads(html).filter((s) => s.open).map((s) => s.title)).toEqual(['Question labels']);
    expect(html).toContain('(a) a. · split');
  });

  it('opens no section for a starter’s copy, and the sub-parts and worksheet defaults for the student’s own rule set', () => {
    const open = (kind: EditingKind) => sectionHeads(settings([], structuredClone(questionN), kind)).filter((s) => s.open).map((s) => s.title);
    expect(open('copy')).toEqual([]);
    expect(open('own')).toEqual(['Sub-parts', 'Worksheet defaults']);
  });

  it('opens only the first section that needs a fix by itself', () => {
    const errors = [
      { field: 'subPartStyles', message: 'Pick a sub-part style.' },
      { field: 'endMarker.text', message: 'Type the end marker.' },
    ];
    expect(sectionHeads(settings(errors)).filter((s) => s.open).map((s) => s.title)).toEqual(['End marker']);
  });

  it('opens no section for a name that needs a fix, which shows under the name', () => {
    const html = settings([{ field: 'name', message: 'Give the rule set a name.' }]);
    expect(sectionHeads(html).filter((s) => s.open).map((s) => s.title)).toEqual(['Question labels']);
    expect(html).not.toContain('Needs a fix');
    expect(html.indexOf('Give the rule set a name.')).toBeLessThan(html.indexOf('class="shead'));
  });
});

describe('the settings column’s hints', () => {
  it('starts every placeholder with “e.g.”', () => {
    const placeholders = [...settings().matchAll(/placeholder="([^"]*)"/g)].map(([, text]) => text);
    expect(placeholders.length).toBeGreaterThanOrEqual(3);
    for (const text of placeholders) expect(text).toMatch(/^e\.g\. /);
  });

  it('names each example after its setting', () => {
    const names = [...settings().matchAll(/aria-label="(Example: [^"]*)"/g)].map(([, name]) => name);
    expect(names).toEqual([
      'Example: label words',
      'Example: labels look like',
      'Example: sub-part styles',
      'Example: a sub-part on the label’s line',
      'Example: multiple-choice questions',
    ]);
    expect(settings()).not.toContain('Show example');
  });
});
