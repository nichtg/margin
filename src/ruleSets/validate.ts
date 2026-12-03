import type { RuleSet } from '../engine';

/** Something wrong with a Rule Set, tied to the field the student should fix. */
export interface RuleSetProblem {
  /** Dotted path of the field, e.g. "questionLabel.advancedPattern". */
  field: string;
  /** A readable sentence for the student. */
  message: string;
}

export interface ValidateContext {
  /** Names of the other Rule Sets in the library. */
  takenNames?: readonly string[];
}

type Check = (ruleSet: RuleSet, context: ValidateContext) => RuleSetProblem[];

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

/**
 * Every check a Rule Set must pass before it is saved. Add a check here when
 * the editor gains a section that can hold invalid input.
 */
const checks: Check[] = [checkName, checkLabelForm, checkAdvancedPattern];

/** List what is wrong with a Rule Set; an empty list means it is valid. */
export function validateRuleSet(ruleSet: RuleSet, context: ValidateContext = {}): RuleSetProblem[] {
  return checks.flatMap((check) => check(ruleSet, context));
}
