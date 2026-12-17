import { describe, expect, it } from 'vitest';
import type { RuleSet } from '../../src/engine';
import { starterRuleSets } from '../../src/ruleSets/starters';
import type { RuleSetError } from '../../src/ruleSets/validate';
import { ruleSetCaption, ruleSetDetails, sectionFor, sectionSummary, shownErrors } from '../../src/ui/ruleSets/summaries';

const questionN = starterRuleSets[0];
const edited = (change: (r: RuleSet) => void): RuleSet => {
  const copy = structuredClone(questionN);
  change(copy);
  return copy;
};

describe('Rule set section summaries', () => {
  it('sum up the Question N starter in one line per closed section', () => {
    expect(sectionSummary('labels', questionN)).toBe('Question 3 · start of a line');
    expect(sectionSummary('parts', questionN)).toBe('(a) a. · split');
    expect(sectionSummary('defaults', questionN)).toBe('¼ page · cover page kept');
    expect(sectionSummary('zones', questionN)).toBe('Found automatically');
    expect(sectionSummary('end', questionN)).toBe('Found automatically');
  });

  it('show an example label in the rule set’s own style', () => {
    const bare = starterRuleSets[2];
    expect(sectionSummary('labels', bare)).toBe('3. · start of a line');
    expect(sectionSummary('labels', edited((r) => ((r.questionLabel.numberStyle = '(1)'), (r.questionLabel.startOfLineOnly = false))))).toBe(
      'Question (3) · anywhere',
    );
    expect(sectionSummary('labels', edited((r) => (r.questionLabel.trailingPunctuation = [':'])))).toBe('Question 3: · start of a line');
    expect(sectionSummary('labels', edited((r) => (r.questionLabel.numberStyle = 'roman')))).toBe('Question iii · start of a line');
    expect(sectionSummary('labels', edited((r) => (r.questionLabel.advancedPattern = 'Q(\\d+)')))).toBe('Advanced pattern');
  });

  it('say how sub-parts are found and whether they get their own working space', () => {
    expect(sectionSummary('parts', edited((r) => (r.splitPolicy = { structured: false, mcq: false })))).toBe('(a) a. · kept whole');
    expect(sectionSummary('parts', edited((r) => (r.subPartStyles = [])))).toBe('None');
  });

  it('give manual zones, a typed end marker and other defaults', () => {
    const manual = edited((r) => {
      r.ignoreZones = { mode: 'manual', top: 0.09, bottom: 0.075 };
      r.endMarker = { mode: 'manual', text: 'End of paper' };
      r.defaults = { workingSpace: 'page', keepFrontMatter: false };
    });
    expect(sectionSummary('zones', manual)).toBe('Top 9% · bottom 7.5%');
    expect(sectionSummary('end', manual)).toBe('“End of paper”');
    expect(sectionSummary('defaults', manual)).toBe('1 page · no cover page');
    expect(sectionSummary('end', edited((r) => (r.endMarker = { mode: 'none' })))).toBe('None');
  });

  it('find the section that holds a field with an error, and none for the name above the sections', () => {
    expect(sectionFor('name')).toBeUndefined();
    expect(sectionFor('questionLabel.advancedPattern')).toBe('labels');
    expect(sectionFor('subPartStyles')).toBe('parts');
    expect(sectionFor('defaults.workingSpace')).toBe('defaults');
    expect(sectionFor('ignoreZones')).toBe('zones');
    expect(sectionFor('endMarker.text')).toBe('end');
  });
});

describe('Field errors the rule set editor shows', () => {
  const noName: RuleSetError = { field: 'name', message: 'Give the rule set a name.' };
  const noWord: RuleSetError = { field: 'questionLabel.words', message: 'Add a label word.' };

  it('are none before the student leaves a field or presses Done', () => {
    expect(shownErrors([noName, noWord], [], false)).toEqual([]);
  });

  it('are the ones in the name or the sections the student has left', () => {
    expect(shownErrors([noName, noWord], ['name'], false)).toEqual([noName]);
    expect(shownErrors([noName, noWord], ['labels'], false)).toEqual([noWord]);
  });

  it('are all of them once Done was pressed', () => {
    expect(shownErrors([noName, noWord], [], true)).toEqual([noName, noWord]);
  });
});

describe('Rule set caption under the picker', () => {
  it('is the rule set’s description when it has one', () => {
    expect(ruleSetCaption(questionN)).toBe('Labels like "Question 3", "Question 3:" or "Question 7A".');
  });

  it('gives example Question Labels when there is no description', () => {
    const plain = (change: (r: RuleSet) => void) => edited((r) => (delete r.description, change(r)));
    expect(ruleSetCaption(plain(() => {}))).toBe('Labels like “Question 3”, “Question 3:” or “Question 3.”.');
    expect(ruleSetCaption(plain((r) => (r.questionLabel.trailingPunctuation = [')'])))).toBe('Labels like “Question 3)”.');
    expect(ruleSetCaption(plain((r) => (r.questionLabel.advancedPattern = 'Q(\\d+)')))).toBe('Labels matched by an advanced pattern.');
  });
});

describe('Rule set details', () => {
  const detail = (ruleSet: RuleSet, row: string) => new Map(ruleSetDetails(ruleSet)).get(row);

  it('spell out ignore zones, end marker and splitting', () => {
    expect([detail(questionN, 'Ignore zones'), detail(questionN, 'End marker'), detail(questionN, 'Split into sub-parts')]).toEqual([
      'automatic',
      'automatic',
      'structured questions',
    ]);
    const manual = edited((r) => {
      r.ignoreZones = { mode: 'manual', top: 0.1, bottom: 0.05 };
      r.endMarker = { mode: 'manual', text: 'END OF PAPER' };
      r.splitPolicy = { structured: true, mcq: true };
    });
    expect([detail(manual, 'Ignore zones'), detail(manual, 'End marker'), detail(manual, 'Split into sub-parts')]).toEqual([
      'top 10%, bottom 5% of each page',
      '"END OF PAPER"',
      'structured questions and multiple-choice questions',
    ]);
    const none = edited((r) => {
      r.endMarker = { mode: 'none' };
      r.splitPolicy = { structured: false, mcq: false };
    });
    expect([detail(none, 'End marker'), detail(none, 'Split into sub-parts')]).toEqual(['none', 'never']);
  });

  it('name the working space as the settings do, not by its stored value', () => {
    expect(detail(edited((r) => (r.defaults.workingSpace = 'page')), 'Working space')).toBe('1 page');
    expect(detail(edited((r) => (r.defaults.workingSpace = 'full')), 'Working space')).toBe('2 pages');
  });
});
