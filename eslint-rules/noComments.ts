import type { AST as EslintAst, Rule } from 'eslint';
import type { AST } from 'svelte-eslint-parser';

const DIRECTIVE_PREFIXES = ['eslint-disable', 'eslint-enable', '@ts-expect-error', '@ts-ignore', 'svelte-ignore', '/ <reference'];

interface FoundComment {
  range: EslintAst.Range;
  loc: EslintAst.SourceLocation;
  text: string;
}

interface Placement {
  comment: FoundComment;
  lineStart: number;
  lineEnd: number;
  standalone: boolean;
}

function isDirective(comment: FoundComment): boolean {
  const text = comment.text.trimStart();
  return DIRECTIVE_PREFIXES.some((prefix) => text.startsWith(prefix));
}

function placementIn(source: string, comment: FoundComment): Placement {
  const [start, end] = comment.range;
  const lineStart = source.lastIndexOf('\n', start - 1) + 1;
  const newline = source.indexOf('\n', end);
  const lineEnd = newline === -1 ? source.length : newline;
  const standalone = source.slice(lineStart, start).trim() === '' && source.slice(end, lineEnd).trim() === '';
  return { comment, lineStart, lineEnd, standalone };
}

function standaloneRuns(placements: Placement[]): Placement[][] {
  const runs: Placement[][] = [];
  for (const placement of placements) {
    const run = runs.at(-1);
    const previous = run?.at(-1);
    const continues = previous?.standalone && placement.standalone && placement.lineStart === previous.lineEnd + 1;
    if (run && continues) run.push(placement);
    else runs.push([placement]);
  }
  return runs;
}

function removalRange(source: string, run: Placement[]): EslintAst.Range {
  const first = run[0];
  const last = run.at(-1)!;
  if (first.standalone) {
    if (last.lineEnd < source.length) return [first.lineStart, last.lineEnd + 1];
    return [Math.max(first.lineStart - 1, 0), last.lineEnd];
  }
  const [start, end] = first.comment.range;
  const leadingSpace = /[ \t]*$/.exec(source.slice(first.lineStart, start))![0].length;
  return [start - leadingSpace, end];
}

export default {
  meta: {
    type: 'suggestion',
    fixable: 'code',
    schema: [],
    messages: { comment: 'Remove this comment: names and the folder README carry the meaning.' },
  },
  create(context) {
    const source = context.sourceCode.text;
    const found: FoundComment[] = context.sourceCode.getAllComments().map((c) => ({ range: c.range!, loc: c.loc!, text: c.value }));
    const report = (run: Placement[]) => {
      const range = removalRange(source, run);
      run.forEach(({ comment }, index) => {
        const fix = index === 0 ? (fixer: Rule.RuleFixer) => fixer.removeRange(range) : null;
        context.report({ loc: comment.loc, messageId: 'comment', fix });
      });
    };
    return {
      ...({
        SvelteHTMLComment(node: AST.SvelteHTMLComment) {
          found.push({ range: node.range, loc: node.loc, text: node.value });
        },
      } as unknown as Rule.RuleListener),
      'Program:exit'() {
        const placements = found
          .filter((comment) => !isDirective(comment))
          .sort((a, b) => a.range[0] - b.range[0])
          .map((comment) => placementIn(source, comment));
        standaloneRuns(placements).forEach(report);
      },
    };
  },
} satisfies Rule.RuleModule;
