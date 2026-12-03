// Recreated mock-ups for the editor's hover help. See docs/label-examples/README.md.
import discussionN from '../../../docs/label-examples/discussion-n.png';
import mcqStyle from '../../../docs/label-examples/mcq-style.png';
import nDot from '../../../docs/label-examples/n-dot.png';
import qn from '../../../docs/label-examples/qn.png';
import questionN from '../../../docs/label-examples/question-n.png';
import subpartSameLine from '../../../docs/label-examples/subpart-same-line.png';
import subpartsBracketed from '../../../docs/label-examples/subparts-bracketed.png';
import textbookNumbered from '../../../docs/label-examples/textbook-numbered.png';

export interface LabelExample {
  src: string;
  /** What the mock-up shows, for alt text and the caption. */
  caption: string;
}

export const labelExamples = {
  questionN: { src: questionN, caption: 'Labels like "Question 3", highlighted yellow.' },
  qn: { src: qn, caption: 'Labels like "Q1:" with different punctuation after the number.' },
  nDot: { src: nDot, caption: 'Bare numbers like "1." with no label word.' },
  discussionN: {
    src: discussionN,
    caption: 'A custom label word ("Discussion 1"). Mentions inside the text, like "discussion #1", are not labels.',
  },
  textbookNumbered: {
    src: textbookNumbered,
    caption: 'Labels with a letter suffix ("Q7A)") above textbook exercises whose own numbers are not labels.',
  },
  subpartsBracketed: { src: subpartsBracketed, caption: '"(a)" Sub-parts, highlighted blue.' },
  subpartSameLine: { src: subpartSameLine, caption: 'A Sub-part on the same line as the Question Label.' },
  mcqStyle: { src: mcqStyle, caption: 'A multiple-choice Question: options are never split points.' },
} satisfies Record<string, LabelExample>;
