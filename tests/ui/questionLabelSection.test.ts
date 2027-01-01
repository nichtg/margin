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

function choices(html: string, group: string) {
  const start = html.indexOf(`role="group" aria-labelledby="${group}"`);
  const groupHtml = html.slice(start, html.indexOf('class="f-help', start));
  return [...groupHtml.matchAll(/<label[^>]*>.*?<input([^>]*)>(.*?)<\/label>/gs)].map(([, attributes, inner]) => ({
    text: visibleText(inner),
    ticked: /\schecked/.test(attributes),
    disabled: /\sdisabled/.test(attributes),
    describedBy: /aria-describedby="([^"]+)"/.exec(attributes)?.[1],
  }));
}

const texts = (html: string, group: string) => choices(html, group).map((c) => c.text);
const ticked = (html: string, group: string) => choices(html, group).filter((c) => c.ticked).map((c) => c.text);
const disabled = (html: string, group: string) => choices(html, group).filter((c) => c.disabled).map((c) => c.text);
const button = (html: string, name: string) =>
  [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/gs)].find(([, attributes, inner]) => attributes.includes(`aria-label="${name}"`) || visibleText(inner) === name)?.[1];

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
    ]);
    expect(ticked(html, 'labels-look')).toEqual(['Question 3', 'Question 3.', 'Question 3:', 'Question 3A']);
    expect(button(html, 'Other')).toBeDefined();
    expect(visibleText(html)).toContain('The space after the word is optional');
  });

  it('keeps the space after a short word, and shows bare numbers with no word', () => {
    const short = renderSection(QuestionLabelSection, ruleSet((r) => (r.questionLabel.words = ['Q', 'Question'])));
    expect(texts(short, 'labels-look').slice(0, 3)).toEqual(['Q 3', 'Q 3.', 'Q 3:']);

    const bare = renderSection(QuestionLabelSection, ruleSet((r) => (r.questionLabel.words = [])));
    expect(texts(bare, 'labels-look')).toEqual(['3', '3.', '3:', '3A', '3)', '3-']);
  });

  it('lists a custom symbol after the number as a ticked choice with a button that removes it', () => {
    const html = renderSection(QuestionLabelSection, ruleSet((r) => (r.questionLabel.trailingPunctuation = ['', '*'])));

    expect(texts(html, 'labels-look').at(-1)).toBe('Question 3*');
    expect(ticked(html, 'labels-look')).toContain('Question 3*');
    expect(button(html, 'Remove Question 3*')).toBeDefined();
    expect(button(html, 'Remove Question 3.')).toBeUndefined();
  });

  it('keeps the only ticked ending ticked, and says why', () => {
    const two = renderSection(QuestionLabelSection, ruleSet((r) => (r.questionLabel.trailingPunctuation = ['', '.'])));
    expect(disabled(two, 'labels-look')).toEqual([]);
    expect(visibleText(two)).not.toContain('Keep at least one.');

    const html = renderSection(QuestionLabelSection, ruleSet((r) => (r.questionLabel.trailingPunctuation = ['.'])));
    expect(ticked(html, 'labels-look')).toEqual(['Question 3.', 'Question 3A']);
    expect(disabled(html, 'labels-look')).toEqual(['Question 3.']);
    const reason = choices(html, 'labels-look').find((c) => c.disabled)!.describedBy;
    expect(visibleText(new RegExp(`<p[^>]*id="${reason}"[^>]*>.*?</p>`, 's').exec(html)![0])).toBe('Keep at least one.');
  });

  it('counts no symbols at all as nothing after the number, the only ending', () => {
    const html = renderSection(QuestionLabelSection, ruleSet((r) => (r.questionLabel.trailingPunctuation = [])));
    expect(disabled(html, 'labels-look')).toEqual(['Question 3']);
  });

  it('keeps a custom symbol that is the only ending from being removed', () => {
    const html = renderSection(QuestionLabelSection, ruleSet((r) => (r.questionLabel.trailingPunctuation = ['*'])));
    expect(disabled(html, 'labels-look')).toEqual(['Question 3*']);
    expect(button(html, 'Remove Question 3*')).toMatch(/\sdisabled/);
  });

  it('keeps the advanced pattern closed, and turns off the options it replaces while set', () => {
    const plain = renderSection(QuestionLabelSection, ruleSet());
    expect(plain).toMatch(/<details class="advanced[^"]*"(?![^>]*open)/);
    expect(disabled(plain, 'labels-look')).toEqual([]);

    const html = renderSection(QuestionLabelSection, ruleSet((r) => {
      r.questionLabel.advancedPattern = '^Problem (\\d+)';
      r.questionLabel.trailingPunctuation = ['.'];
    }));
    expect(html).toMatch(/<details class="advanced[^"]*"(?![^>]*open)/);
    expect(disabled(html, 'labels-look')).toEqual(texts(html, 'labels-look'));
    expect(button(html, 'Other')).toMatch(/\sdisabled/);
    expect(visibleText(html)).not.toContain('Keep at least one.');
    expect(html).toMatch(/<input[^>]*id="label-words"[^>]*disabled/);
    expect(html).toMatch(/<select[^>]*id="number-style"[^>]*disabled/);
    expect(visibleText(html)).toContain('Off while an advanced pattern is filled in.');
  });
});

describe('the Sub-parts section', () => {
  it('offers four sub-part styles and keeps any other style the rule set uses', () => {
    const html = renderSection(SubPartsSection, ruleSet((r) => (r.subPartStyles = ['(a)', 'a)'])));

    expect(texts(html, 'sub-part-styles')).toEqual(['(a)', 'a.', '(i)', '1.', 'a)']);
    expect(ticked(html, 'sub-part-styles')).toEqual(['(a)', 'a)']);
  });

  it('lets every sub-part style be unticked', () => {
    const html = renderSection(SubPartsSection, ruleSet((r) => (r.subPartStyles = ['(a)'])));
    expect(disabled(html, 'sub-part-styles')).toEqual([]);
  });
});
