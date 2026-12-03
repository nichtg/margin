import type { RuleSet, WorkingSpaceAmount } from '../engine';
import { SUB_PART_STYLES } from '../engine/subParts';

// Something wrong with a Rule Set, tied to the field the student should fix.
export interface RuleSetError {
  // Dotted path of the field, e.g. "questionLabel.advancedPattern".
  field: string;
  // A readable sentence for the student.
  message: string;
}

export interface ValidateContext {
  // Names of the other Rule Sets in the library.
  takenNames?: readonly string[];
}

type Check = (ruleSet: RuleSet, context: ValidateContext) => RuleSetError[];

const checkName: Check = (ruleSet, { takenNames = [] }) => {
  const name = ruleSet.name.trim();
  if (!name) return [{ field: 'name', message: 'Give the Rule Set a name.' }];
  if (takenNames.some((t) => t.trim() === name)) {
    return [{ field: 'name', message: `Another Rule Set is already called "${name}".` }];
  }
  return [];
};

const checkAdvancedPattern: Check = (ruleSet) => {
  const source = ruleSet.questionLabel.advancedPattern?.trim();
  if (!source) return [];
  const field = 'questionLabel.advancedPattern';
  let pattern: RegExp;
  try {
    pattern = new RegExp(source, 'u'); // the engine's flags, less "g"
  } catch (e) {
    // Keeps the browser's reason, dropping its "Invalid regular expression: /…/u:" prefix.
    const reason = (e as Error).message.split(': ').pop()!;
    return [{ field, message: `The advanced pattern isn't valid: ${reason}.` }];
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
        message:
          'With no label word, any number starting a line would count as a Question. ' +
          'Add a label word, pick a number style such as "1." or "(1)", or require punctuation after the number.',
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
      message: `Margin does not know the Sub-part style${unknown.length > 1 ? 's' : ''} ${list}. Pick from ${choices} instead.`,
    },
  ];
};

// Manual Ignore Zones must leave at least this fraction of the page for Questions.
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
  return [{ field: 'endMarker.text', message: 'Type the words that mark the end of the last Question, such as "END OF PAPER".' }];
};

// Every amount, so adding one to WorkingSpaceAmount fails to compile until listed here.
const workingSpaceAmounts: Record<WorkingSpaceAmount, true> = { page: true, quarter: true, half: true, full: true };

// The editor offers only valid amounts, but Share Links and Rule Set Files are untrusted.
const checkDefaults: Check = (ruleSet) => {
  if (Object.hasOwn(workingSpaceAmounts, ruleSet.defaults.workingSpace)) return [];
  return [{ field: 'defaults.workingSpace', message: 'Choose a default Working Space amount: ¼ page, ½ page, 1 page or own page.' }];
};

// Every check a Rule Set must pass before it is saved. Add a check here when
// the editor gains a section that can hold invalid input.
const checks: Check[] = [
  checkName,
  checkLabelForm,
  checkAdvancedPattern,
  checkSubPartStyles,
  checkIgnoreZones,
  checkEndMarker,
  checkDefaults,
];

// List what is wrong with a Rule Set; an empty list means it is valid.
export function validateRuleSet(ruleSet: RuleSet, context: ValidateContext = {}): RuleSetError[] {
  return checks.flatMap((check) => check(ruleSet, context));
}
