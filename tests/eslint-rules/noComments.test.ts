import noComments from '../../eslint-rules/noComments';
import { ruleTester, svelte } from '../support/ruleTester';

const comment = { messageId: 'comment' };

ruleTester.run('no-comments', noComments, {
  valid: [
    `const page = 1;`,
    `const url = 'https://example.com/a // b';`,
    `// eslint-disable-next-line no-console\nconsole.log(1);`,
    `/* eslint-disable no-console */\nconsole.log(1);`,
    `// @ts-expect-error the type is wrong\nconst page: number = '1';`,
    `// @ts-ignore\nconst page: number = '1';`,
    `/// <reference types="vitest/config" />\nconst page = 1;`,
    svelte(`<script>\n  // svelte-ignore state_referenced_locally\n  const page = 1;\n</script>`),
    svelte(`<!-- svelte-ignore a11y_no_noninteractive_tabindex -->\n<div tabindex="0"></div>`),
  ],
  invalid: [
    { code: `// Opens the page\nconst page = 1;`, output: `const page = 1;`, errors: [comment] },
    { code: `const page = 1; // the first page\nconst next = 2;`, output: `const page = 1;\nconst next = 2;`, errors: [comment] },
    { code: `const page = /* first */ 1;`, output: `const page = 1;`, errors: [comment] },
    {
      code: `function open() {\n  // Reads the page\n  // and then the next\n  return 1;\n}`,
      output: `function open() {\n  return 1;\n}`,
      errors: [comment, comment],
    },
    { code: `/**\n * Opens the page.\n */\nconst page = 1;`, output: `const page = 1;`, errors: [comment] },
    { code: `// TODO: global page\nconst page = 1;`, output: `const page = 1;`, errors: [comment] },
    { code: `// eslint is a linter\nconst page = 1;`, output: `const page = 1;`, errors: [comment] },
    {
      ...svelte(`<script>\n  // The first page\n  const page = 1;\n</script>`),
      output: `<script>\n  const page = 1;\n</script>`,
      errors: [comment],
    },
    {
      ...svelte(`<div>\n  <!-- The toolbar -->\n  <p>Tools</p>\n</div>`),
      output: `<div>\n  <p>Tools</p>\n</div>`,
      errors: [comment],
    },
    {
      ...svelte(`<p>Tools <!-- inline --></p>`),
      output: `<p>Tools</p>`,
      errors: [comment],
    },
  ],
});
