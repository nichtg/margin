import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import QuestionLabelSection from '../../src/ui/ruleSets/sections/QuestionLabelSection.svelte';
import SubPartsSection from '../../src/ui/ruleSets/sections/SubPartsSection.svelte';
import { starterRuleSets } from '../../src/ruleSets/starters';
import type { RuleSet } from '../../src/engine';

const visibleText = (html: string) =>
  html.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const ruleSet = (change: (r: RuleSet) => void = () => {}): RuleSet => {
  const r = structuredClone(starterRuleSets[0]);
  change(r);
  return r;
};

const renderSection = (component: typeof QuestionLabelSection, r: RuleSet) =>
  render(component, { props: { ruleSet: r, errors: [], sample: { plan: null, heights: [] } } }).body;

function toggles(html: string, group: string) {
  const start = html.indexOf(`aria-labelledby="${group}"`);
  const groupHtml = html.slice(start, html.indexOf('</div>', start));
  return [...groupHtml.matchAll(/<button([^>]*)>(.*?)<\/button>/gs)].map(([, attributes, inner]) => ({
    text: visibleText(inner),
    pressed: /aria-pressed="true"/.test(attributes),
    disabled: /\sdisabled/.test(attributes),
  }));
}

const texts = (html: string, group: string) => toggles(html, group).map((t) => t.text);
const pressed = (html: string, group: string) => toggles(html, group).filter((t) => t.pressed).map((t) => t.text);

describe('the Question labels section', () => {
  it('shows each label look with the first label word and a space', () => {
    const html = renderSection(QuestionLabelSection, ruleSet());

    expect(texts(html, 'labels-look')).toEqual([
      'Question 3',
      'Question 3.',
      'Question 3:',
      'Question 3A',
      'Question 3)',
      'Question 3-',
      '+ Other',
    ]);
    expect(pressed(html, 'labels-look')).toEqual(['Question 3', 'Question 3.', 'Question 3:', 'Question 3A']);
    expect(visibleText(html)).toContain('The space after the word is optional');
  });

  it('keeps the space after a short word, and shows bare numbers with no word', () => {
    const short = renderSection(QuestionLabelSection, ruleSet((r) => (r.questionLabel.words = ['Q', 'Question'])));
    expect(texts(short, 'labels-look').slice(0, 3)).toEqual(['Q 3', 'Q 3.', 'Q 3:']);

    const bare = renderSection(QuestionLabelSection, ruleSet((r) => (r.questionLabel.words = [])));
    expect(texts(bare, 'labels-look')).toEqual(['3', '3.', '3:', '3A', '3)', '3-', '+ Other']);
  });

  it('shows a custom symbol after the number as a pressed toggle that removes it', () => {
    const html = renderSection(QuestionLabelSection, ruleSet((r) => (r.questionLabel.trailingPunctuation = ['', '*'])));

    expect(texts(html, 'labels-look')).toContain('Question 3* ×');
    expect(pressed(html, 'labels-look')).toContain('Question 3* ×');
    expect(html).toContain('aria-label="Remove Question 3*"');
  });

  it('keeps the advanced pattern closed, and turns off the options it replaces while set', () => {
    const plain = renderSection(QuestionLabelSection, ruleSet());
    expect(plain).toMatch(/<details class="advanced[^"]*"(?![^>]*open)/);
    expect(toggles(plain, 'labels-look').some((t) => t.disabled)).toBe(false);

    const html = renderSection(QuestionLabelSection, ruleSet((r) => (r.questionLabel.advancedPattern = '^Problem (\\d+)')));
    expect(html).toMatch(/<details class="advanced[^"]*"(?![^>]*open)/);
    expect(toggles(html, 'labels-look').every((t) => t.disabled)).toBe(true);
    expect(html).toMatch(/<input[^>]*id="label-words"[^>]*disabled/);
    expect(html).toMatch(/<select[^>]*id="number-style"[^>]*disabled/);
    expect(visibleText(html)).toContain('Off while an advanced pattern is filled in.');
  });
});

describe('the Sub-parts section', () => {
  it('offers four sub-part styles and keeps any other style the rule set uses', () => {
    const html = renderSection(SubPartsSection, ruleSet((r) => (r.subPartStyles = ['(a)', 'a)'])));

    expect(texts(html, 'sub-part-styles')).toEqual(['(a)', 'a.', '(i)', '1.', 'a)']);
    expect(pressed(html, 'sub-part-styles')).toEqual(['(a)', 'a)']);
  });
});
