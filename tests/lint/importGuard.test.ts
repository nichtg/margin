import { ESLint } from 'eslint';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

const root = join(__dirname, '..', '..');
const eslint = new ESLint({ cwd: root });

vi.setConfig({ testTimeout: 30_000 });

async function rulesBroken(code: string, file: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: join(root, file) });
  return result.messages.map((m) => m.ruleId ?? m.message);
}

const importing = (path: string) => `import { buildWorksheet } from '${path}';\nexport const build = buildWorksheet;\n`;

describe('the bundle guard on imports', () => {
  it.each(['../engine', '../engine/index', '../engine/index.ts', '../engine/index.js', '../engine/openSource', '../engine/openSource.ts', '../../engine/openSource.js'])(
    'stops workspace and UI code importing %s',
    async (path) => {
      expect(await rulesBroken(importing(path), 'src/workspace/example.ts')).toEqual(['@typescript-eslint/no-restricted-imports']);
      expect(await rulesBroken(importing(path), 'src/ui/editor/example.ts')).toEqual(['@typescript-eslint/no-restricted-imports']);
    },
  );

  it('allows the PDF-free engine modules and type imports from the index', async () => {
    expect(await rulesBroken(importing('../engine/editorEdits'), 'src/workspace/example.ts')).toEqual([]);
    expect(await rulesBroken(importing('../engine/editorEdits.ts'), 'src/workspace/example.ts')).toEqual([]);
    expect(await rulesBroken("import type { Plan } from '../engine/index.ts';\nexport type Kept = Plan;\n", 'src/workspace/example.ts')).toEqual([]);
  });

  it('leaves the worker free to import the engine', async () => {
    expect(await rulesBroken(importing('../engine/index.ts'), 'src/worker/example.ts')).toEqual([]);
  });
});
