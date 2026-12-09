import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const results = join(root, 'test-results');
const playwrightVersion = JSON.parse(readFileSync(join(root, 'node_modules', '@playwright', 'test', 'package.json'), 'utf8')).version;
const image = `mcr.microsoft.com/playwright:v${playwrightVersion}-noble`;

const inContainer = [
  'tar -C /src --exclude=./node_modules --exclude=./dist --exclude=./.git --exclude=./test-results -cf - . | tar -C /work -xf -',
  'npm ci --no-audit --no-fund',
  'npx vite build',
  'npx playwright test "$@"',
].join(' && ');

mkdirSync(results, { recursive: true });
const run = spawnSync(
  'docker',
  [
    'run', '--rm', '--ipc=host',
    '--mount', `type=bind,source=${root},target=/src,readonly`,
    '--mount', `type=bind,source=${results},target=/work/test-results`,
    '--mount', 'type=volume,source=margin-e2e-npm-cache,target=/root/.npm',
    '-w', '/work',
    image,
    'bash', '-c', inContainer, 'bash', ...process.argv.slice(2),
  ],
  { stdio: 'inherit' },
);

if (run.error) {
  console.error(`Could not start Docker (${run.error.message}). Install Docker Desktop and start it, then run again.`);
  process.exit(1);
}
process.exit(run.status ?? 1);
