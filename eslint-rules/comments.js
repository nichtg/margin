// Keeps comments in `//` style, at most MAX_LINES lines each, and free of
// pointers to specs, ADRs or issues that a reader would have to open.
const MAX_LINES = 2;
const DIRECTIVE = /^\s*(eslint|@ts-|global\b|<reference)/;
const OUTSIDE_REFERENCE = /\b(ADR|spec)\b|\bissue\s*#\d+|\(#\d+\)/i;

export default {
  meta: {
    type: 'suggestion',
    fixable: 'code',
    schema: [],
    messages: {
      tooLong: 'Comments are at most {{max}} lines. Say what the code does in one short line; leave the rest to names and the docs.',
      blockComment: 'Write comments with `//`.',
      outsideReference: 'Explain the code here instead of pointing to a spec, ADR or issue.',
    },
  },
  create(context) {
    return {
      Program() {
        const comments = context.sourceCode.getAllComments().filter((c) => !DIRECTIVE.test(c.value));
        let run = [];
        const flush = () => {
          if (run.length === 0) return;
          const lines = run.at(-1).loc.end.line - run[0].loc.start.line + 1;
          if (lines > MAX_LINES) {
            context.report({ loc: { start: run[0].loc.start, end: run.at(-1).loc.end }, messageId: 'tooLong', data: { max: MAX_LINES } });
          }
          run = [];
        };
        for (const comment of comments) {
          if (comment.type === 'Block' && !comment.value.includes('\n')) {
            const text = comment.value.replace(/^\*+/, '').trim();
            context.report({ node: comment, messageId: 'blockComment', fix: (fixer) => fixer.replaceText(comment, `// ${text}`) });
          }
          if (OUTSIDE_REFERENCE.test(comment.value)) context.report({ node: comment, messageId: 'outsideReference' });
          const previous = run.at(-1);
          const continues = previous && previous.type === 'Line' && comment.type === 'Line' && comment.loc.start.line === previous.loc.end.line + 1;
          if (!continues) flush();
          run.push(comment);
        }
        flush();
      },
    };
  },
};
