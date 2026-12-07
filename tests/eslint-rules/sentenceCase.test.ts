import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import sentenceCase, { COPY_TERMS } from '../../eslint-rules/sentenceCase';
import { ruleTester, svelte } from '../support/ruleTester';

const capitalised = (term: string) => ({ messageId: 'capitalisedTerm', data: { term } });

ruleTester.run('sentence-case', sentenceCase, {
  valid: [
    `const label = 'Download the worksheet';`,
    `const label = 'Worksheet ready';`,
    `const label = 'Done. Questions are marked.';`,
    `const caption = 'Labels like "Question 3", highlighted yellow.';`,
    `const name = 'Starts at Question N';`,
    `const label = \`Jump to Question \${n}\`;`,
    `import Worksheet from './views/Worksheet';`,
    svelte(`<p>Worksheet ready</p>`),
    svelte(`<span>Jump to Question {n}</span>`),
    svelte(`<button aria-label="Delete question">x</button>`),
    svelte(`<style>.grip { color: red; } /* A merged Sub-part shares the Working Space */</style>`),
  ],
  invalid: [
    { code: `const label = 'Download the Worksheet';`, errors: [capitalised('Worksheet')] },
    { code: `const label = \`\${count} Questions found\`;`, errors: [capitalised('Questions')] },
    { ...svelte(`<p>Download the Worksheet</p>`), errors: [capitalised('Worksheet')] },
    { ...svelte(`<p>{count} Questions found</p>`), errors: [capitalised('Questions')] },
    { ...svelte(`<button aria-label="Delete Question {n} and its Sub-parts">x</button>`), errors: [capitalised('Sub-parts')] },
    { ...svelte(`<script>const label = 'Open the Rule Set';</script>`), errors: [capitalised('Rule Set')] },
  ],
});

it('checks only terms the glossary defines', () => {
  const glossary = readFileSync(join(__dirname, '..', '..', 'docs', 'GLOSSARY.md'), 'utf8');
  expect(COPY_TERMS.filter((term) => !glossary.includes(`**${term}**:`))).toEqual([]);
});
