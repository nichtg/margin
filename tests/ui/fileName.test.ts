import { describe, expect, it } from 'vitest';
import { splitName } from '../../src/ui/workspace/FileName.svelte';

describe('FileName: which end of a long name stays whole', () => {
  it('keeps a short last two words whole, so only the middle is cut', () => {
    expect(splitName('CS2040 Final Exam AY23-24 Paper 2.pdf')).toEqual(['CS2040 Final Exam AY23-24', 'Paper 2.pdf']);
  });

  it('keeps a last word of up to 24 characters whole', () => {
    expect(splitName('Week 4 Repetition_Looping.pdf')).toEqual(['Week 4', 'Repetition_Looping.pdf']);
  });

  it('keeps no end whole when the last word is longer, so the name is cut at its end and its start still shows', () => {
    expect(splitName('Week 4 SC1001_T04_Repetition_Looping.pdf')).toEqual(['', 'Week 4 SC1001_T04_Repetition_Looping.pdf']);
  });
});
