// Checks that the lint config fails code that is hard to read or dead, in source files and Svelte components.
import { ESLint } from 'eslint';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..', '..');
const eslint = new ESLint({ cwd: root });

async function rulesBroken(code: string, file = 'src/engine/example.ts'): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: join(root, file) });
  return result.messages.map((m) => m.ruleId ?? m.message);
}

// A function `count` lines long.
const longFunction = (count: number) => `export function long(): number {\n  let n = 0;\n${'  n++;\n'.repeat(count - 4)}  return n;\n}\n`;

describe('readable and concise code', () => {
  it('passes small, clear code', async () => {
    expect(await rulesBroken('export const twice = (n: number) => n * 2;\n')).toEqual([]);
  });

  it('fails an unused import, an unused variable and unreachable code', async () => {
    const code = "import { join } from 'node:path';\nexport function f(): number {\n  const unused = 1;\n  return 2;\n  console.log('never');\n}\n";
    expect(await rulesBroken(code)).toEqual(['@typescript-eslint/no-unused-vars', '@typescript-eslint/no-unused-vars', 'no-unreachable']);
  });

  it('fails a function with more than 4 parameters', async () => {
    expect(await rulesBroken('export const f = (a: number, b: number, c: number, d: number, e: number) => a + b + c + d + e;\n')).toEqual(['max-params']);
  });

  it('fails blocks nested more than 3 deep', async () => {
    const code = 'export function f(a: boolean) {\n  if (a) {\n    if (a) {\n      if (a) {\n        if (a) {\n          return 1;\n        }\n      }\n    }\n  }\n  return 0;\n}\n';
    expect(await rulesBroken(code)).toEqual(['max-depth']);
  });

  it('fails a function with a complexity over 12', async () => {
    const branches = Array.from({ length: 12 }, (_, i) => `  if (n === ${i}) return ${i};\n`).join('');
    expect(await rulesBroken(`export function f(n: number): number {\n${branches}  return -1;\n}\n`)).toEqual(['complexity']);
  });

  it('fails a source function over 50 lines, but not a long test', async () => {
    expect(await rulesBroken(longFunction(50))).toEqual([]);
    expect(await rulesBroken(longFunction(51))).toEqual(['max-lines-per-function']);
    expect(await rulesBroken(longFunction(51), 'tests/engine/example.test.ts')).toEqual([]);
  });

  it('checks the script of a Svelte component', async () => {
    const code = "<script lang=\"ts\">\n  import { tick } from 'svelte';\n  const f = (a: number, b: number, c: number, d: number, e: number) => a + b + c + d + e;\n</script>\n\n<p>{f(1, 2, 3, 4, 5)}</p>\n";
    expect(await rulesBroken(code, 'src/ui/Example.svelte')).toEqual(['@typescript-eslint/no-unused-vars', 'max-params']);
  });
});
