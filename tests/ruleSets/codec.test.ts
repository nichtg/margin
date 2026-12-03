import { describe, expect, it } from 'vitest';
import type { RuleSet } from '../../src/engine';
import {
  decodeShareLink,
  encodeShareLink,
  fromAny,
  fromFile,
  isShareLink,
  RuleSetDecodeError,
  ruleSetFileName,
  toFile,
} from '../../src/ruleSets/codec';
import { starterRuleSets } from '../../src/ruleSets/starters';

const BASE = 'https://margin.example/';

/** Every optional field set, every list long, and text that needs escaping. */
const maximal: RuleSet = {
  formatVersion: 1,
  name: 'CS2040 Tutorials — AY24/25 "Week" #3 & <more> 数学 ✓',
  description: 'Line one\nLine two, with emoji 🧮 and a backslash \\',
  questionLabel: {
    words: ['Question', 'Qn', 'Problem', 'Discussion', 'Q'],
    numberStyle: 'roman',
    trailingPunctuation: ['', '.', ')', ':'],
    allowLetterSuffix: true,
    startOfLineOnly: false,
    advancedPattern: '^(?:Q|Question)\\s*(\\d+)[.:]?',
  },
  subPartStyles: ['(a)', 'a.', 'a)', '(i)', 'i.', '1.'],
  ignoreZones: { mode: 'manual', top: 0.0825, bottom: 0.115 },
  endMarker: { mode: 'manual', text: 'END OF PAPER' },
  splitPolicy: { structured: true, mcq: true },
  defaults: { workingSpace: 'full', keepFrontMatter: false },
};
const everyRuleSet = [...starterRuleSets, maximal].map((r) => [r.name, r] as const);

describe('Share Links', () => {
  it.each(everyRuleSet)('round-trips "%s"', async (_name, ruleSet) => {
    const link = await encodeShareLink(ruleSet, BASE);

    expect(await decodeShareLink(link)).toEqual(ruleSet);
  });

  it('tells a Share Link from any other address', async () => {
    expect(isShareLink(await encodeShareLink(maximal, BASE))).toBe(true);
    expect(isShareLink(BASE)).toBe(false);
    expect(isShareLink(BASE + '#about')).toBe(false);
  });

  it('keeps the Rule Set in the fragment, never the path or query', async () => {
    const link = new URL(await encodeShareLink(starterRuleSets[0], BASE + 'app/?x=1'));

    expect(link.origin + link.pathname + link.search).toBe('https://margin.example/app/?x=1');
    expect(link.hash.length).toBeGreaterThan(10);
    expect(link.href).not.toContain('Question');
  });
});

describe('format version 1, as stored by students', () => {
  // Frozen samples: as the Rule Set format evolves, these must keep decoding
  // (migrated forward) to the same Rule Set.
  const v1RuleSet: RuleSet = {
    formatVersion: 1,
    name: 'CS2040 Tutorials',
    description: 'Weekly sheets',
    questionLabel: {
      words: ['Q'],
      numberStyle: '1',
      trailingPunctuation: ['', ':', '.', ')'],
      allowLetterSuffix: true,
      startOfLineOnly: true,
    },
    subPartStyles: ['(a)', 'a.', '1.'],
    ignoreZones: { mode: 'auto' },
    endMarker: { mode: 'auto' },
    splitPolicy: { structured: true, mcq: false },
    defaults: { workingSpace: 'half', keepFrontMatter: true },
  };

  it('decodes a v1 Share Link', async () => {
    const link =
      'https://margin.example/#rule-set=1bZDBasMwEER_JcypARGS0pOvhZ4SkuLSQkMPG3vtCMuSs1qRmuB_L3LTW89vNaM3NzRBetJ3lmiDR7ExiOl0INFSR8cRxREPtIQBrWCwWeHLwLY-CH8Gn_kNfagZBShpwGTAvt6RdCz_sDg4q4fgbDVmGlVSpUm4RqGS2KCvLigacpEng5obSk7nkmuQzvq2HKjKgWdyDQw65uFFgtcdqebGnDIZeOrz1XP5uH5aL96SBrHkInJmrMQOOtvig7lz4yKemTXTS-KY0ZZO7O619TzCaxb3qT-xzMugwAYGKmSd9e0h-UoT_cYeAYMCBnmyZX5IzoXrlvMfy9Q09vvPNyqJ7put9bz3brwLTD8';

    expect(await decodeShareLink(link)).toMatchObject(v1RuleSet);
  });

  it('decodes a v1 Rule Set File', () => {
    const file = `{
      "formatVersion": 1,
      "name": "CS2040 Tutorials",
      "description": "Weekly sheets",
      "questionLabel": {
        "words": ["Q"],
        "numberStyle": "1",
        "trailingPunctuation": ["", ":", ".", ")"],
        "allowLetterSuffix": true,
        "startOfLineOnly": true
      },
      "subPartStyles": ["(a)", "a.", "1."],
      "ignoreZones": { "mode": "auto" },
      "endMarker": { "mode": "auto" },
      "splitPolicy": { "structured": true, "mcq": false },
      "defaults": { "workingSpace": "half", "keepFrontMatter": true }
    }`;

    expect(fromFile(file)).toMatchObject(v1RuleSet);
  });
});

describe('bad input', () => {
  /** Run `decode` and return the readable error it gives. */
  async function errorFrom(decode: () => unknown): Promise<RuleSetDecodeError> {
    try {
      await decode();
    } catch (e) {
      expect(e).toBeInstanceOf(RuleSetDecodeError);
      return e as RuleSetDecodeError;
    }
    throw new Error('expected the input to be rejected');
  }

  it('rejects a truncated Share Link', async () => {
    const link = await encodeShareLink(maximal, BASE);

    const error = await errorFrom(() => decodeShareLink(link.slice(0, -20)));
    expect(error.message).toMatch(/Share Link is broken or incomplete/);
  });

  it('rejects a tampered Share Link', async () => {
    const link = await encodeShareLink(maximal, BASE);
    const middle = Math.floor(link.length * 0.75);
    const tampered = link.slice(0, middle) + (link[middle] === 'A' ? 'B' : 'A') + link.slice(middle + 1);

    const error = await errorFrom(() => decodeShareLink(tampered));
    expect(error.message).toMatch(/Share Link is broken or incomplete/);
  });

  it.each([
    ['a link with no Rule Set', 'https://margin.example/'],
    ['a link to something else', 'https://example.com/#section-2'],
    ['characters outside base64url', 'https://margin.example/#rule-set=1***'],
    ['an unknown codec', 'https://margin.example/#rule-set=9abcdef'],
  ])('rejects %s', async (_what, link) => {
    const error = await errorFrom(() => decodeShareLink(link));
    expect(error.message).toMatch(/Share Link/);
  });

  it.each([
    ['text that is not JSON', 'hello there', /isn't a Margin Rule Set/],
    ['JSON that is not an object', '[1, 2, 3]', /isn't a Margin Rule Set/],
    ['JSON from something else', '{"name": "package", "version": "1.0.0"}', /isn't a Margin Rule Set/],
    ['a Rule Set from a newer Margin', JSON.stringify({ ...maximal, formatVersion: 99 }), /newer version of Margin/],
    ['an unknown number style', JSON.stringify({ ...maximal, questionLabel: { ...maximal.questionLabel, numberStyle: 'banana' } }), /questionLabel\.numberStyle/],
    ['a missing section', JSON.stringify({ ...maximal, splitPolicy: undefined }), /splitPolicy/],
    ['a manual Ignore Zone without sizes', JSON.stringify({ ...maximal, ignoreZones: { mode: 'manual' } }), /ignoreZones\.top/],
    ['a list holding a non-string', JSON.stringify({ ...maximal, subPartStyles: ['(a)', 7] }), /subPartStyles/],
    ['an unknown Sub-part style', JSON.stringify({ ...maximal, subPartStyles: ['(a)', '[x]'] }), /Sub-part style "\[x\]"/],
    ['an unknown Working Space amount', JSON.stringify({ ...maximal, defaults: { ...maximal.defaults, workingSpace: 'double' } }), /Working Space/],
    ['a blank name',JSON.stringify({ ...maximal, name: '  ' }), /Give the Rule Set a name/],
    ['a broken advanced pattern', JSON.stringify({ ...maximal, questionLabel: { ...maximal.questionLabel, advancedPattern: '(' } }), /advanced pattern isn't valid/],
  ])('rejects a Rule Set File holding %s', async (_what, text, message) => {
    const error = await errorFrom(() => fromFile(text));
    expect(error.message).toMatch(message);
  });
});

describe('importing whatever the student has', () => {
  it('accepts a Share Link, with or without surrounding space', async () => {
    const link = await encodeShareLink(maximal, BASE);

    expect(await fromAny(`  ${link}\n`)).toEqual(maximal);
  });

  it('accepts Rule Set File contents and pasted JSON', async () => {
    expect(await fromAny(toFile(maximal))).toEqual(maximal);
    expect(await fromAny(JSON.stringify(starterRuleSets[2]))).toEqual(starterRuleSets[2]);
  });

  it('rejects anything else with a readable error', async () => {
    await expect(fromAny('')).rejects.toThrow(/Paste a Share Link/);
    await expect(fromAny('see you at the tutorial')).rejects.toThrow(RuleSetDecodeError);
    await expect(fromAny('https://example.com/notes')).rejects.toThrow(/isn't a Margin Share Link/);
  });
});

describe('Rule Set Files', () => {
  it.each(everyRuleSet)('round-trips "%s"', (_name, ruleSet) => {
    expect(fromFile(toFile(ruleSet))).toEqual(ruleSet);
  });

  it('is readable JSON that carries formatVersion', () => {
    const text = toFile(starterRuleSets[1]);

    expect(text).toContain('\n  "formatVersion": 1,');
    expect(JSON.parse(text).name).toBe('QN');
  });

  it('is named after the Rule Set, with characters file systems refuse replaced', () => {
    expect(ruleSetFileName({ ...maximal, name: 'CS2040 Tutorials' })).toBe('CS2040 Tutorials.margin.json');
    expect(ruleSetFileName({ ...maximal, name: 'AY24/25: "Week" <3>?' })).toBe('AY24-25- -Week- -3--.margin.json');
  });
});
