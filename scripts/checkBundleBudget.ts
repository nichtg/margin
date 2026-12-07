import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BUDGET_KB = 520;
const dist = join(import.meta.dirname, '..', 'dist');
const toolPage = readFileSync(join(dist, 'app.html'), 'utf8');
const initialChunks = [...toolPage.matchAll(/<(?:script type="module"|link rel="modulepreload")[^>]*\s(?:src|href)="\/([^"]+\.js)"/g)].map((match) => match[1]);
if (initialChunks.length === 0) {
  console.error('No entry chunk found in dist/app.html. Run `npm run build` first.');
  process.exit(1);
}

const sizeKb = initialChunks.reduce((total, chunk) => total + statSync(join(dist, chunk)).size, 0) / 1000;
console.log(`Main entry chunk and its preloads: ${sizeKb.toFixed(1)} kB of ${BUDGET_KB} kB (${initialChunks.join(', ')})`);
if (sizeKb > BUDGET_KB) {
  console.error('The main bundle is over budget. Keep pdf-lib and pdf.js out of UI and workspace code, or raise BUDGET_KB on purpose.');
  process.exit(1);
}
