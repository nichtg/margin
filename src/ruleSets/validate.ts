import type { RuleSet } from '../engine';
import { SUB_PART_STYLES } from '../engine/subParts';
import { EVERY_WORKING_SPACE_AMOUNT, WORKING_SPACE_WORDS } from './workingSpaceWords';

export type RuleSetField =
  | 'name'
  | 'questionLabel.words'
  | 'questionLabel.advancedPattern'
  | 'subPartStyles'
  | 'ignoreZones'
  | 'endMarker.text'
  | 'defaults.workingSpace';

export interface RuleSetError {
  field: RuleSetField;
  message: string;
}

export interface ValidateContext {
  takenNames?: readonly string[];
}

type Check = (ruleSet: RuleSet, context: ValidateContext) => RuleSetError[];

const checkName: Check = (ruleSet, { takenNames = [] }) => {
  const name = ruleSet.name.trim();
  if (!name) return [{ field: 'name', message: 'Give the rule set a name.' }];
  if (takenNames.some((t) => t.trim() === name)) {
    return [{ field: 'name', message: `Another rule set is already called "${name}".` }];
  }
  return [];
};

const PLAIN_PATTERN_ERRORS: [RegExp, string][] = [
  [/Unterminated group|missing \)/i, 'unclosed bracket'],
  [/Unmatched '\)'/i, 'a closing bracket has no opening one'],
  [/Unterminated character class/i, 'unclosed square bracket'],
  [/Nothing to repeat/i, '*, + or ? has nothing before it'],
  [/at end of pattern/i, 'it ends with a lone \\'],
  [/Invalid group/i, '“(?” starts a kind of group Margin doesn’t know'],
];

const plainPatternError = (browserMessage: string) =>
  PLAIN_PATTERN_ERRORS.find(([test]) => test.test(browserMessage))?.[1] ?? 'it can’t be read';

const checkAdvancedPattern: Check = (ruleSet) => {
  const source = ruleSet.questionLabel.advancedPattern?.trim();
  if (!source) return [];
  const field: RuleSetField = 'questionLabel.advancedPattern';
  let pattern: RegExp;
  try {
    pattern = new RegExp(source, 'u');
  } catch (e) {
    return [{ field, message: `The advanced pattern isn't valid: ${plainPatternError((e as Error).message)}.` }];
  }
  if (pattern.test('')) {
    return [{ field, message: 'The advanced pattern must not match empty text. Make sure it needs at least one character.' }];
  }
  return [];
};

const checkLabelForm: Check = (ruleSet) => {
  const label = ruleSet.questionLabel;
  if (label.advancedPattern?.trim()) return [];
  const hasWord = label.words.some((w) => w.trim());
  const bareNumberAllowed = label.trailingPunctuation.length === 0 || label.trailingPunctuation.includes('');
  if (!hasWord && label.numberStyle === '1' && bareNumberAllowed) {
    return [
      {
        field: 'questionLabel.words',
        message: 'Add a label word, such as "Q" in "Q1".',
      },
    ];
  }
  return [];
};

const checkSubPartStyles: Check = (ruleSet) => {
  const known: readonly string[] = SUB_PART_STYLES;
  const unknown = ruleSet.subPartStyles.filter((s) => !known.includes(s));
  if (unknown.length === 0) return [];
  const list = unknown.map((s) => `"${s}"`).join(', ');
  const choices = `${SUB_PART_STYLES.slice(0, -1).join(', ')} or ${SUB_PART_STYLES.at(-1)}`;
  return [
    {
      field: 'subPartStyles',
      message: `Margin does not know the sub-part style${unknown.length > 1 ? 's' : ''} ${list}. Pick from ${choices} instead.`,
    },
  ];
};

export const MIN_CONTENT_FRACTION = 0.1;

const checkIgnoreZones: Check = (ruleSet) => {
  const zones = ruleSet.ignoreZones;
  if (zones.mode !== 'manual') return [];
  const inRange = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1;
  if (!inRange(zones.top) || !inRange(zones.bottom) || zones.top + zones.bottom > 1 - MIN_CONTENT_FRACTION) {
    return [{ field: 'ignoreZones', message: 'The top and bottom bands overlap or cover nearly the whole page. Drag them back towards the edges.' }];
  }
  return [];
};

const checkEndMarker: Check = (ruleSet) => {
  const marker = ruleSet.endMarker;
  if (marker.mode !== 'manual' || /[\p{L}\p{N}]/u.test(marker.text)) return [];
  return [{ field: 'endMarker.text', message: 'Type the words that mark the end of the last question, such as "END OF PAPER".' }];
};

const checkDefaults: Check = (ruleSet) => {
  if (Object.hasOwn(WORKING_SPACE_WORDS, ruleSet.defaults.workingSpace)) return [];
  return [{ field: 'defaults.workingSpace', message: `Choose a default working space amount: ${EVERY_WORKING_SPACE_AMOUNT}.` }];
};

const checks: Check[] = [
  checkName,
  checkLabelForm,
  checkAdvancedPattern,
  checkIgnoreZones,
  checkEndMarker,
  checkSubPartStyles,
  checkDefaults,
];

export function validateRuleSet(ruleSet: RuleSet, context: ValidateContext = {}): RuleSetError[] {
  return checks.flatMap((check) => check(ruleSet, context));
}
