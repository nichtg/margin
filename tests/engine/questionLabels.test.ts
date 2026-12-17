import { describe, expect, it } from 'vitest';
import { buildWorksheet, type RuleSet } from '../../src/engine';
import { starterRuleSets } from '../../src/ruleSets/starters';
import { makeSourcePdf } from '../fixtures/sourcePdf';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const starter = (name: string): RuleSet => {
  const found = starterRuleSets.find((r) => r.name === name);
  if (!found) throw new Error(`No starter named ${name}`);
  return found;
};

const numbersOf = async (source: Uint8Array, ruleSet: RuleSet) => {
  const { plan } = await buildWorksheet(source, { ruleSet, options: defaultOptions, edits: {} });
  return plan;
};

describe('"QN" starter: tutor labels over pasted textbook exercises', () => {
  it('accepts Q1, Q2), Q7), Q7A), Q8) and ignores textbook numbers and mid-line references', async () => {
    const tutorLabel = (text: string, y: number) => ({ text, x: 72, y, font: 'Helvetica-Bold' as const });
    const source = await makeSourcePdf({
      pages: [
        {
          lines: [
            tutorLabel('Q1', 80),
            { text: 'Show that the relation is reflexive.', x: 72, y: 100 },
            tutorLabel('Q2) Textbook p.12', 200),
            { text: '12.', x: 72, y: 220, font: 'Helvetica-Bold' },
            { text: 'Prove the claim for all n.', x: 96, y: 220 },
            tutorLabel('Q3', 400),
            tutorLabel('Q4)', 480),
            tutorLabel('Q5', 560),
            tutorLabel('Q6)', 640),
          ],
          images: [{ x: 72, y: 240, width: 300, height: 120 }],
        },
        {
          lines: [tutorLabel('Q7) Textbook p.180', 80)],
          images: [{ x: 72, y: 100, width: 400, height: 300 }],
        },
        {
          lines: [
            tutorLabel('Q7A)', 80),
            { text: '21.', x: 72, y: 100, font: 'Helvetica-Bold' },
            { text: 'a. Write the truth table.', x: 96, y: 120 },
            { text: 'Hint: reuse the method from p.180/Q21+23 above.', x: 96, y: 140 },
            tutorLabel('Q8)', 300),
            { text: 'Ans: 21) F,T,T', x: 72, y: 320 },
          ],
        },
      ],
    });

    const plan = await numbersOf(source, starter('QN'));

    expect(plan.questions.map((q) => [q.number, q.labelText])).toEqual([
      ['1', 'Q1'],
      ['2', 'Q2)'],
      ['3', 'Q3'],
      ['4', 'Q4)'],
      ['5', 'Q5'],
      ['6', 'Q6)'],
      ['7', 'Q7)'],
      ['7A', 'Q7A)'],
      ['8', 'Q8)'],
    ]);
    expect(plan.rejectedCandidates).toEqual([]);
  });
});

describe('"Discussion N" labels', () => {
  const discussionN: RuleSet = {
    ...structuredClone(starter('Question N')),
    name: 'Discussion N',
    questionLabel: { ...starter('Question N').questionLabel, words: ['Discussion'] },
  };

  it('does not take "discussion #2" or "Further discussion:" in body text as labels', async () => {
    const bold = (text: string, y: number) => ({ text, x: 72, y, font: 'Helvetica-Bold' as const });
    const source = await makeSourcePdf({
      header: { lines: [{ text: 'CS1231S Discussion Sheet', x: 200, y: 40 }] },
      pages: [
        {
          lines: [
            bold('Discussion 1', 100),
            { text: 'Recall the proof from lecture. We return to it in discussion #2 below.', x: 72, y: 120 },
            { text: 'Further discussion: why does the induction step need n >= 1?', x: 72, y: 140 },
            { text: 'def f(n):', x: 90, y: 170, font: 'Courier' },
            { text: '    return 2 * n', x: 90, y: 185, font: 'Courier' },
            bold('Discussion 2', 400),
            { text: 'Generalise the result of Discussion 1 to all integers.', x: 72, y: 420 },
          ],
        },
        { lines: [bold('Discussion 3', 100), { text: 'Further discussion:', x: 72, y: 120 }] },
      ],
    });

    const plan = await numbersOf(source, discussionN);

    expect(plan.questions.map((q) => [q.number, q.labelText])).toEqual([
      ['1', 'Discussion 1'],
      ['2', 'Discussion 2'],
      ['3', 'Discussion 3'],
    ]);
    expect(plan.rejectedCandidates).toEqual([
      expect.objectContaining({
        lineText: 'Generalise the result of Discussion 1 to all integers.',
        reason: 'not-at-line-start',
      }),
    ]);
  });
});

describe('"N." starter: bare numbers', () => {
  it('finds "1.", "2." labels but not truth-table rows that start with digits', async () => {
    const source = await makeSourcePdf({
      footer: { lines: [{ text: 'Page {page} of {pages}', x: 260, y: 810 }] },
      pages: [
        {
          lines: [
            { text: 'Tutorial 3: Logic', x: 72, y: 60, size: 16 },
            { text: '1. Simplify the expression below.', x: 72, y: 120 },
            { text: 'a. Use the distributive law.', x: 90, y: 140 },
            { text: '(b) Use De Morgan.', x: 90, y: 160 },
            { text: '2. Complete the truth table.', x: 72, y: 300 },
            { text: 'p q r out', x: 90, y: 320 },
            { text: '3 is the number of inputs.', x: 90, y: 335 },
            { text: '0 0 1 1', x: 90, y: 350 },
            { text: '1 0 1 0', x: 90, y: 365 },
            { text: '3 1 1 1', x: 90, y: 380 },
            { text: '3. Prove the identity.', x: 72, y: 500 },
          ],
        },
      ],
    });

    const plan = await numbersOf(source, starter('N.'));

    expect(plan.questions.map((q) => [q.number, q.labelText])).toEqual([
      ['1', '1.'],
      ['2', '2.'],
      ['3', '3.'],
    ]);
    expect(plan.rejectedCandidates).toEqual([]);
  });
});

describe('"QN:" labels with hanging indents', () => {
  it('finds each label, including one followed on the same line by a numbered Sub-part', async () => {
    const source = await makeSourcePdf({
      footer: { lines: [{ text: '{page}', x: 295, y: 810 }] },
      pages: [
        {
          lines: [
            { text: 'Q1:', x: 72, y: 100 },
            { text: 'Let f(x) = x^2 + 3x. Find f\'(x) and', x: 100, y: 100 },
            { text: 'evaluate Q at x = 2, where Q = f(2) - 1.', x: 100, y: 115 },
            { text: 'Q2:', x: 72, y: 250 },
            { text: 'Show that sum_{k=1}^{n} k = n(n+1)/2.', x: 100, y: 250 },
            { text: 'Q3:', x: 72, y: 400 },
            { text: 'Q3 above is a special case of Q2:', x: 100, y: 400 },
            { text: 'Q4:', x: 72, y: 550 },
            { text: '1. Express 0.75 as a fraction.', x: 100, y: 550 },
            { text: '2. Express 3/8 as a decimal.', x: 100, y: 565 },
          ],
        },
      ],
    });

    const plan = await numbersOf(source, starter('QN'));

    expect(plan.questions.map((q) => [q.number, q.labelText])).toEqual([
      ['1', 'Q1:'],
      ['2', 'Q2:'],
      ['3', 'Q3:'],
      ['4', 'Q4:'],
    ]);
    expect(plan.rejectedCandidates.map((c) => [c.labelText, c.reason])).toEqual([
      ['Q3', 'not-at-line-start'],
      ['Q2:', 'not-at-line-start'],
    ]);
  });
});

describe('the sequence rule with lettered Question numbers', () => {
  it('after N accepts N+1 or NA, and after NA accepts NB or N+1', async () => {
    const labels = ['Q6', 'Q7', 'Q7B', 'Q7A', 'Q7C', 'Q7B', 'Q9', 'Q8', 'Q8A', 'Q9'];
    const source = await makeSourcePdf({
      pages: [{ lines: labels.map((text, i) => ({ text, x: 72, y: 80 + i * 70 })) }],
    });

    const plan = await numbersOf(source, starter('QN'));

    expect(plan.questions.map((q) => q.number)).toEqual(['6', '7', '7A', '7B', '8', '8A', '9']);
    expect(plan.rejectedCandidates.map((c) => [c.number, c.reason])).toEqual([
      ['7B', 'out-of-sequence'],
      ['7C', 'out-of-sequence'],
      ['9', 'out-of-sequence'],
    ]);
  });
});

describe('number styles and the advanced pattern', () => {
  const withLabel = (questionLabel: Partial<RuleSet['questionLabel']>): RuleSet => {
    const base = structuredClone(starter('N.'));
    return { ...base, name: 'Custom', questionLabel: { ...base.questionLabel, ...questionLabel } };
  };
  const pdfWithLines = (texts: string[]) =>
    makeSourcePdf({ pages: [{ lines: texts.map((text, i) => ({ text, x: 72, y: 80 + i * 60 })) }] });

  it('matches "1)" style and not "1." or "(1)"', async () => {
    const source = await pdfWithLines(['1) Define a set.', '2. Not a label.', '(2) Not a label.', '2) Prove it.']);

    const plan = await numbersOf(source, withLabel({ numberStyle: '1)' }));

    expect(plan.questions.map((q) => q.labelText)).toEqual(['1)', '2)']);
  });

  it('matches "(1)" style with a label word', async () => {
    const source = await pdfWithLines(['Problem (1)', 'Problem 2', 'Problem (2) continued']);

    const plan = await numbersOf(source, withLabel({ words: ['Problem'], numberStyle: '(1)' }));

    expect(plan.questions.map((q) => [q.number, q.labelText])).toEqual([
      ['1', 'Problem (1)'],
      ['2', 'Problem (2)'],
    ]);
  });

  it('matches Roman numerals and numbers them as integers', async () => {
    const source = await pdfWithLines(['Part I', 'Part II', 'Part IIII', 'Part III', 'Part IV', 'Part IX']);

    const plan = await numbersOf(source, withLabel({ words: ['Part'], numberStyle: 'roman' }));

    expect(plan.questions.map((q) => [q.number, q.labelText])).toEqual([
      ['1', 'Part I'],
      ['2', 'Part II'],
      ['3', 'Part III'],
      ['4', 'Part IV'],
    ]);
    expect(plan.rejectedCandidates.map((c) => [c.labelText, c.reason])).toEqual([['Part IX', 'out-of-sequence']]);
  });

  it('matches lower-case Roman numerals with trailing punctuation', async () => {
    const source = await pdfWithLines(['i. First', 'ii. Second', 'iii) Third']);

    const plan = await numbersOf(source, withLabel({ numberStyle: 'roman', trailingPunctuation: ['.', ')'] }));

    expect(plan.questions.map((q) => q.labelText)).toEqual(['i.', 'ii.', 'iii)']);
  });

  it('matches a custom symbol after the number, with or without a space after the word', async () => {
    const source = await pdfWithLines(['Question 1* Warm up', 'Question 2 Not a label.', 'Question2* Harder', 'Question 3*Not a label.']);

    const plan = await numbersOf(source, withLabel({ words: ['Question'], numberStyle: '1', trailingPunctuation: ['*'] }));

    expect(plan.questions.map((q) => q.labelText)).toEqual(['Question 1*', 'Question2*']);
  });

  it('uses the advanced pattern instead of the form, taking the number from its first group', async () => {
    const source = await pdfWithLines(['Ex 1-1 Warm up', 'Ex 1-2 Harder', 'Ex 1-2A Extra', 'see Ex 1-3', 'Ex 1-3 Last']);

    const plan = await numbersOf(source, withLabel({ advancedPattern: 'Ex 1-(\\d+[A-Z]?)' }));

    expect(plan.questions.map((q) => [q.number, q.labelText])).toEqual([
      ['1', 'Ex 1-1'],
      ['2', 'Ex 1-2'],
      ['2A', 'Ex 1-2A'],
      ['3', 'Ex 1-3'],
    ]);
    expect(plan.rejectedCandidates.map((c) => [c.labelText, c.reason])).toEqual([['Ex 1-3', 'not-at-line-start']]);
  });

  it('rejects an advanced pattern that is not a valid pattern, with a readable message', async () => {
    const source = await pdfWithLines(['1. Hello']);

    await expect(numbersOf(source, withLabel({ advancedPattern: 'Ex (\\d+' }))).rejects.toThrow(
      /advanced pattern/i,
    );
  });
});

describe('near-misses: labels a fix to the label words or symbols would accept', () => {
  const pdfWithPages = (pages: string[][]) =>
    makeSourcePdf({ pages: pages.map((texts) => ({ lines: texts.map((text, i) => ({ text, x: 72, y: 80 + i * 60 })) })) });

  it('reports each near-miss with the real text on the page and the fix that would accept it', async () => {
    const source = await pdfWithPages([
      ['Qn 1. Define a set.', 'Some working.'],
      ['Question 3) Prove it.', 'Question 4* Bonus.'],
    ]);

    const plan = await numbersOf(source, questionNRuleSet);

    expect(plan.nearMisses.map((m) => [m.labelText, m.page, m.fix])).toEqual([
      ['Qn 1.', 1, { word: 'Qn', symbol: '.' }],
      ['Question 3)', 2, { symbol: ')' }],
      ['Question 4*', 2, { symbol: '*' }],
    ]);
  });

  it('offers only the label word when the symbol is already allowed', async () => {
    const source = await pdfWithPages([['Problem 1 Warm up', 'Problem 2 Harder']]);

    const plan = await numbersOf(source, questionNRuleSet);

    expect(plan.nearMisses.map((m) => [m.labelText, m.fix])).toEqual([
      ['Problem 1', { word: 'Problem' }],
      ['Problem 2', { word: 'Problem' }],
    ]);
  });

  it('leaves out prose that starts with a word and a number, numbers already found, and bare numbers', async () => {
    const source = await pdfWithPages([
      ['Question 1', 'Find 5 values of x.', '2. Explain.', 'Question 2', 'Tutorial 2: Sets', 'Question 3'],
    ]);

    const plan = await numbersOf(source, questionNRuleSet);

    expect(plan.questions.map((q) => q.number)).toEqual(['1', '2', '3']);
    expect(plan.nearMisses).toEqual([]);
  });

  it('with an advanced pattern, reports what the pattern missed with no fix', async () => {
    const source = await pdfWithPages([['Qn 1. Define a set.']]);

    const plan = await numbersOf(source, { ...questionNRuleSet, questionLabel: { ...questionNRuleSet.questionLabel, advancedPattern: 'Ex (\\d+)' } });

    expect(plan.nearMisses.map((m) => [m.labelText, m.fix])).toEqual([['Qn 1.', null]]);
  });

  it('marks where the label sits on its line, as a box in points', async () => {
    const source = await pdfWithPages([['Qn 1. Define a set.']]);

    const [miss] = (await numbersOf(source, questionNRuleSet)).nearMisses;

    expect(miss.left).toBeCloseTo(72);
    expect(miss.right).toBeGreaterThan(miss.left + 15);
    expect(miss.right).toBeLessThan(miss.left + 40);
    expect(miss.top).toBeLessThan(80);
    expect(miss.bottom).toBeGreaterThan(80);
  });
});
