import { describe, expect, it } from 'vitest';
import { buildWorksheet } from '../../src/engine';
import { starterRuleSets, optionsFrom } from '../../src/ruleSets/starters';
import { samplePaperBytes } from '../../src/ui/ruleSets/samplePaper';
import { makeSamplePaper, samplePaperModule } from '../../scripts/samplePaper';

// Rule Set mode previews rules on this built-in paper.
// Run `npm run sample:paper` to write the generated module again after changing the script.
describe('the built-in sample paper', async () => {
  const generated = await makeSamplePaper();
  const questionN = starterRuleSets[0];

  it('is the file Rule Set mode previews on', async () => {
    await expect(samplePaperModule(generated)).toMatchFileSnapshot('../../src/ui/ruleSets/samplePaper.generated.ts');
  });

  it('comes out the same every time it is generated', async () => {
    expect(await makeSamplePaper()).toEqual(generated);
  });

  it('decodes to the generated PDF', () => {
    expect(samplePaperBytes()).toEqual(generated);
  });

  it('holds five questions and seven sub-parts for the Question N starter', async () => {
    const { plan } = await buildWorksheet(generated, { ruleSet: questionN, options: optionsFrom(questionN), edits: {} });
    expect(plan.status).toBe('ok');
    expect(plan.pageCount).toBe(2);
    expect(plan.questions.map((q) => q.labelText)).toEqual(['Question 1', 'Question 2', 'Question 3', 'Question 4', 'Question 5']);
    expect(plan.questions.map((q) => q.subParts.map((s) => s.label))).toEqual([['(a)', '(b)'], [], ['(a)', '(b)', '(c)'], ['(a)', '(b)'], []]);
  });

  it('has a running header and footer for auto ignore zones, and an end marker', async () => {
    const { plan } = await buildWorksheet(generated, { ruleSet: questionN, options: optionsFrom(questionN), edits: {} });
    expect(plan.ignoreZones.zones.map((z) => [z.edge, z.pages])).toEqual([
      ['top', [1, 2]],
      ['bottom', [1, 2]],
    ]);
    expect(plan.endMarker?.text).toBe('End of paper');
  });

  it('finds nothing for a rule set whose labels it does not use', async () => {
    const qn = starterRuleSets[1];
    const { plan } = await buildWorksheet(generated, { ruleSet: qn, options: optionsFrom(qn), edits: {} });
    expect(plan.status).toBe('no-questions');
  });
});
