import { describe, expect, it } from 'vitest';
import { buildWorksheet, type RuleSet } from '../../src/engine';
import { makeSourcePdf, type FixtureLine } from '../fixtures/sourcePdf';
import { readVisibleText } from '../support/visibleText';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const options = { ...defaultOptions, keepFrontMatter: false };
const build = (source: Uint8Array) => buildWorksheet(source, { ruleSet: questionNRuleSet, options, edits: {} });

const paper = (extra: FixtureLine[]) =>
  makeSourcePdf({
    pages: [
      {
        lines: [
          { text: 'Question 1', x: 72, y: 100 },
          { text: 'Body one', x: 72, y: 120 },
          { text: 'Question 2', x: 72, y: 300 },
          { text: 'Body two', x: 72, y: 320 },
          ...extra,
        ],
      },
    ],
  });

describe('End Marker (Auto)', () => {
  it('ends the last Question at "===== End =====" and leaves out everything after it', async () => {
    const source = await paper([
      { text: '===== End =====', x: 200, y: 400 },
      { text: 'Tutor notes: discuss in class', x: 72, y: 420 },
    ]);

    const { plan, worksheetPdf } = await build(source);

    expect(plan.endMarker).toEqual({ text: '===== End =====', page: 1, top: 389 });
    expect(plan.questions.at(-1)!.regions.at(-1)!.bottom).toBeLessThanOrEqual(389);
    const text = (await readVisibleText(worksheetPdf!)).flatMap((p) => p.items.map((i) => i.text));
    expect(text).toEqual(['Question 1', 'Body one', 'Question 2', 'Body two']);
  });

  it.each(['End', 'END OF PAPER', 'End of Questions', 'answers', 'SOLUTIONS', '— Answer Key —', '*** end of paper ***', '__Solutions__'])(
    'recognises "%s" standing alone on its line',
    async (marker) => {
      const { plan } = await build(await paper([{ text: marker, x: 72, y: 400 }]));

      expect(plan.endMarker?.text).toBe(marker);
    },
  );

  it.each(['Ans: 21) F,T,T', 'end;', 'end.', '(End)', 'Answers:', 'Answers may vary.', 'The end of the proof', 'Solutions to (a) only'])(
    'does not treat "%s" as an End Marker',
    async (line) => {
      const { plan } = await build(await paper([{ text: line, x: 72, y: 340 }]));

      expect(plan.endMarker).toBeNull();
      expect(plan.questions.at(-1)!.regions.at(-1)!.bottom).toBeGreaterThan(340);
    },
  );

  it('cuts a trailing "Answers" section whose numbering restarts at 1', async () => {
    const source = await makeSourcePdf({
      pages: [
        {
          lines: [
            { text: 'Question 1', x: 72, y: 100 },
            { text: 'Question 2', x: 72, y: 300 },
            { text: 'Question 3', x: 72, y: 500 },
          ],
        },
        {
          lines: [
            { text: 'Answers', x: 72, y: 100, size: 14 },
            { text: 'Question 1', x: 72, y: 140 },
            { text: 'x = 4', x: 72, y: 160 },
            { text: 'Question 2', x: 72, y: 200 },
            { text: 'Question 3', x: 72, y: 300 },
            { text: 'Question 4', x: 72, y: 400 },
          ],
        },
      ],
    });

    const { plan } = await build(source);

    expect(plan.endMarker).toEqual(expect.objectContaining({ text: 'Answers', page: 2 }));
    expect(plan.questions.map((q) => q.number)).toEqual(['1', '2', '3']);
    expect(plan.questions[2].regions.map((r) => r.page)).toEqual([1]);
    expect(plan.rejectedCandidates).toEqual([]);
  });

  it('only looks after the first Question, so an "Answers" heading in the instructions is kept', async () => {
    const source = await makeSourcePdf({
      pages: [
        {
          lines: [
            { text: 'Answers', x: 72, y: 50 },
            { text: 'Write all answers in the booklet provided.', x: 72, y: 70 },
            { text: 'Question 1', x: 72, y: 200 },
            { text: 'Body', x: 72, y: 220 },
          ],
        },
      ],
    });

    const { plan } = await build(source);

    expect(plan.endMarker).toBeNull();
    expect(plan.frontMatter?.regions).toEqual([{ page: 1, top: expect.any(Number), bottom: expect.any(Number) }]);
  });
});

describe('End Marker (Manual and None)', () => {
  const withMode = (endMarker: RuleSet['endMarker']) => buildWorksheetWith({ ...questionNRuleSet, endMarker });
  const buildWorksheetWith = (ruleSet: RuleSet) => (source: Uint8Array) => buildWorksheet(source, { ruleSet, options, edits: {} });

  it('Manual ends at the typed text, ignoring case and decoration, and not at Auto phrases', async () => {
    const source = await paper([
      { text: 'Answers', x: 72, y: 340 },
      { text: '~~ Fin du devoir ~~', x: 72, y: 400 },
      { text: 'Tutor notes', x: 72, y: 420 },
    ]);

    const { plan, worksheetPdf } = await withMode({ mode: 'manual', text: 'FIN DU DEVOIR' })(source);

    expect(plan.endMarker).toEqual(expect.objectContaining({ text: '~~ Fin du devoir ~~', page: 1 }));
    const text = (await readVisibleText(worksheetPdf!)).flatMap((p) => p.items.map((i) => i.text));
    expect(text).toEqual(['Question 1', 'Body one', 'Question 2', 'Body two', 'Answers']);
  });

  it('None never ends early, even at "END OF PAPER"', async () => {
    const source = await paper([
      { text: 'END OF PAPER', x: 72, y: 400 },
      { text: 'Tutor notes', x: 72, y: 420 },
    ]);

    const { plan, worksheetPdf } = await withMode({ mode: 'none' })(source);

    expect(plan.endMarker).toBeNull();
    const text = (await readVisibleText(worksheetPdf!)).flatMap((p) => p.items.map((i) => i.text));
    expect(text.slice(-2)).toEqual(['END OF PAPER', 'Tutor notes']);
  });
});
