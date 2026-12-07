import type { Rule } from 'eslint';
import type { AST } from 'svelte-eslint-parser';

const PLACEHOLDER = '\u{FFFC}';
const TERM = /\b(?:Rule [Ss]ets?|Questions?|Worksheets?|Working [Ss]paces?|Sub-parts?|Source PDFs?)\b(?!\s+(?:\d|N\b|\{|\u{FFFC}))/gu;
const SENTENCE_START = /(?:^|[.!?]\s+)$/;
const MODULE_SOURCE_PARENTS = new Set(['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration', 'ImportExpression']);

type SvelteCopy = AST.SvelteText | AST.SvelteLiteral;
type SvelteSibling = { type: string };

function capitalisedTerms(text: string): string[] {
  return [...text.matchAll(TERM)]
    .filter((match) => !SENTENCE_START.test(text.slice(0, match.index).trimStart()))
    .map((match) => match[0]);
}

function siblingsOf(node: SvelteCopy): SvelteSibling[] {
  const parent = node.parent as { children?: SvelteSibling[]; value?: SvelteSibling[] };
  return parent.children ?? parent.value ?? [];
}

function withPlaceholders(node: SvelteCopy): string {
  const siblings = siblingsOf(node);
  const index = siblings.indexOf(node);
  const isMustache = (sibling: SvelteSibling | undefined) => sibling?.type === 'SvelteMustacheTag';
  return `${isMustache(siblings[index - 1]) ? PLACEHOLDER : ''}${node.value}${isMustache(siblings[index + 1]) ? PLACEHOLDER : ''}`;
}

export default {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { capitalisedTerm: 'Write "{{term}}" in lowercase: user-facing copy is sentence case.' },
  },
  create(context) {
    const check = (node: Rule.Node | SvelteCopy, text: string) => {
      for (const term of capitalisedTerms(text)) context.report({ loc: node.loc!, messageId: 'capitalisedTerm', data: { term } });
    };
    const checkSvelteCopy = (node: SvelteCopy) => check(node, withPlaceholders(node));
    return {
      Literal(node) {
        if (typeof node.value === 'string' && !MODULE_SOURCE_PARENTS.has(node.parent.type)) check(node, node.value);
      },
      TemplateLiteral(node) {
        check(node, node.quasis.map((quasi) => quasi.value.cooked ?? quasi.value.raw).join(PLACEHOLDER));
      },
      ...({
        SvelteText(node: AST.SvelteText) {
          if (node.parent.type !== 'SvelteStyleElement') checkSvelteCopy(node);
        },
        SvelteLiteral: checkSvelteCopy,
      } as unknown as Rule.RuleListener),
    };
  },
} satisfies Rule.RuleModule;
