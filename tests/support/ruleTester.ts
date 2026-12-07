import { RuleTester } from 'eslint';
import svelteParser from 'svelte-eslint-parser';
import tseslint from 'typescript-eslint';
import { describe, it } from 'vitest';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

export const ruleTester = new RuleTester({ languageOptions: { parser: tseslint.parser } });

export function svelte(code: string): RuleTester.ValidTestCase {
  return { code, filename: 'Component.svelte', languageOptions: { parser: svelteParser, parserOptions: { parser: tseslint.parser } } };
}
