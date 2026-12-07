import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readmeProblems } from '../support/readmes';

const repo = join(__dirname, '..', '..');

describe('folder READMEs', () => {
  it('every source and test folder has a README that lists exactly its files', () => {
    expect(readmeProblems(repo)).toEqual([]);
  });
});

describe('the README check', () => {
  let dir = '';

  function project(files: Record<string, string>): string {
    dir = mkdtempSync(join(tmpdir(), 'margin-readmes-'));
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    return dir;
  }

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const table = (...names: string[]) => ['| File | Purpose |', '| --- | --- |', ...names.map((n) => `| \`${n}\` | does a thing |`)].join('\n');

  it('passes when every folder lists exactly its files', () => {
    const root = project({
      'src/README.md': table('app.ts'),
      'src/app.ts': '',
      'src/engine/README.md': table('index.ts'),
      'src/engine/index.ts': '',
    });
    expect(readmeProblems(root)).toEqual([]);
  });

  it('fails when a folder has no README', () => {
    const root = project({ 'src/README.md': table('app.ts'), 'src/app.ts': '', 'src/engine/index.ts': '' });
    expect(readmeProblems(root)).toEqual(['src/engine has no README.md']);
  });

  it('fails when a file is missing from its README', () => {
    const root = project({ 'src/README.md': table('app.ts'), 'src/app.ts': '', 'src/landing.ts': '' });
    expect(readmeProblems(root)).toEqual(['src/README.md does not list landing.ts']);
  });

  it('fails when a README names a file that does not exist', () => {
    const root = project({ 'src/README.md': table('app.ts', 'gone.ts'), 'src/app.ts': '' });
    expect(readmeProblems(root)).toEqual(['src/README.md lists gone.ts, which does not exist']);
  });

  it('lets the tests README list the files of its subfolders', () => {
    const root = project({
      'tests/README.md': table('engine/boundaries.test.ts'),
      'tests/engine/boundaries.test.ts': '',
    });
    expect(readmeProblems(root)).toEqual([]);
  });

  it('skips generated files', () => {
    const root = project({
      'src/README.md': table('samplePaper.ts'),
      'src/samplePaper.ts': '',
      'src/samplePaper.generated.ts': '',
    });
    expect(readmeProblems(root)).toEqual([]);
  });
});
