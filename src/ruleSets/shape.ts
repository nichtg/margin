// Checks that a decoded value has the structure of a Rule Set, so a damaged or
// hand-edited Share Link or Rule Set File cannot reach the editor or the Engine.
// `validateRuleSet` then checks the rules a well-formed Rule Set must follow.
// Fields not listed here are kept as they are: add a line when the Rule Set
// gains a field.
import type { RuleSetError } from './validate';

type Shape = (value: unknown, field: string) => RuleSetError[];

const wrongType = (field: string, expected: string): RuleSetError[] => [
  { field, message: `${field} should be ${expected}.` },
];

const string: Shape = (v, f) => (typeof v === 'string' ? [] : wrongType(f, 'text'));
const boolean: Shape = (v, f) => (typeof v === 'boolean' ? [] : wrongType(f, 'true or false'));
const fraction: Shape = (v, f) =>
  typeof v === 'number' && v >= 0 && v < 1 ? [] : wrongType(f, 'a fraction of the page from 0 to 1');
const optional =
  (shape: Shape): Shape =>
  (v, f) =>
    v === undefined ? [] : shape(v, f);
const oneOf =
  (...options: string[]): Shape =>
  (v, f) =>
    options.includes(v as string) ? [] : wrongType(f, `one of ${options.map((o) => `"${o}"`).join(', ')}`);
const listOf =
  (shape: Shape): Shape =>
  (v, f) =>
    Array.isArray(v) ? v.flatMap((item, i) => shape(item, `${f}[${i}]`)) : wrongType(f, 'a list');
const object =
  (fields: Record<string, Shape>): Shape =>
  (v, f) => {
    if (!isRecord(v)) return wrongType(f, 'a group of settings');
    return Object.entries(fields).flatMap(([key, shape]) => shape(v[key], f ? `${f}.${key}` : key));
  };
/** An object whose remaining fields depend on its `mode`. */
const byMode =
  (modes: Record<string, Record<string, Shape>>): Shape =>
  (v, f) => {
    if (!isRecord(v)) return wrongType(f, 'a group of settings');
    const fields = modes[v.mode as string];
    if (!fields) return oneOf(...Object.keys(modes))(v.mode, `${f}.mode`);
    return object(fields)(v, f);
  };

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const ruleSetShape = object({
  name: string,
  description: optional(string),
  questionLabel: object({
    words: listOf(string),
    numberStyle: oneOf('1', '1.', '1)', '(1)', 'roman'),
    trailingPunctuation: listOf(string),
    allowLetterSuffix: boolean,
    startOfLineOnly: boolean,
    advancedPattern: optional(string),
  }),
  subPartStyles: listOf(string),
  ignoreZones: byMode({ auto: {}, manual: { top: fraction, bottom: fraction } }),
  endMarker: byMode({ auto: {}, manual: { text: string }, none: {} }),
  splitPolicy: object({ structured: boolean, mcq: boolean }),
  defaults: object({
    workingSpace: string, // validateRuleSet checks the amount
    keepFrontMatter: boolean,
  }),
});

/** What is missing or of the wrong kind in a would-be current-format Rule Set. */
export function ruleSetShapeErrors(value: unknown): RuleSetError[] {
  return ruleSetShape(value, '');
}
