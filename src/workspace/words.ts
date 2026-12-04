// Every word the batch list and failure cards use for a paper's status, so a wording change is one edit.

// The outcomes a finished paper is counted under in the batch header.
export type CountedStatus = 'ready' | 'to-check' | 'cant-open';

// The words for each counted status, after a number ("3 to check") and as a heading.
export const STATUS_WORDS: Record<CountedStatus, { count: string; heading: string }> = {
  ready: { count: 'ready', heading: 'Ready' },
  'to-check': { count: 'to check', heading: 'To check' },
  'cant-open': { count: 'can’t open', heading: 'Can’t open' },
};

// The heading for papers the batch hasn't finished yet.
export const WORKING_HEADING = 'Working';

// Why Margin couldn't make a Worksheet from a paper.
export type Failure = 'unreadable' | 'no-questions' | 'password' | 'damaged' | 'not-pdf' | 'unknown';

// What a failure card's buttons do: mark questions by hand, add a new copy of the file,
// pick another rule set, or take the paper off the list.
export type FailureAction = 'mark' | 'replace' | 'other-rule-set' | 'remove';

export interface FailureWords {
  status: 'to-check' | 'cant-open';
  // The short reason and next step on the paper's row in the batch list.
  reason: string;
  fix: string;
  // The failure card on the canvas.
  title: string;
  body: (ruleSetName: string) => string;
  primary: { action: FailureAction; label: string };
  others: { action: FailureAction; label: string }[];
}

const REMOVE = { action: 'remove', label: 'Remove from batch' } as const;

export const FAILURES: Record<Failure, FailureWords> = {
  unreadable: {
    status: 'to-check',
    reason: 'Scanned, so no text to read',
    fix: 'Mark them in the editor',
    title: 'This paper is a scan',
    body: () => 'Its pages are pictures, so there is no text for Margin to read. Mark the questions yourself and Margin adds the working space.',
    primary: { action: 'mark', label: 'Mark questions' },
    others: [REMOVE],
  },
  'no-questions': {
    status: 'to-check',
    reason: 'No questions found',
    fix: 'Mark them in the editor',
    title: 'Margin couldn’t find questions',
    body: (ruleSetName) =>
      `None of the text matched the labels in ${ruleSetName}. Mark the questions yourself in the editor, or try a rule set that fits this paper.`,
    primary: { action: 'mark', label: 'Mark questions' },
    others: [{ action: 'other-rule-set', label: 'Try another rule set' }, REMOVE],
  },
  password: {
    status: 'cant-open',
    reason: 'Password-protected',
    fix: 'Add the unlocked copy',
    title: 'This PDF has a password',
    body: () => 'Margin can’t open locked files. Open it in your PDF viewer, save a copy without the password, then add that copy here.',
    primary: { action: 'replace', label: 'Add the unlocked copy' },
    others: [REMOVE],
  },
  damaged: {
    status: 'cant-open',
    reason: 'File is damaged',
    fix: 'Add a new copy',
    title: 'This PDF is damaged',
    body: () => 'Part of the file is missing, often because a download stopped early. Download it again, then add the new copy here.',
    primary: { action: 'replace', label: 'Add a new copy' },
    others: [REMOVE],
  },
  'not-pdf': {
    status: 'cant-open',
    reason: 'Not a PDF',
    fix: 'Add the PDF',
    title: 'This file isn’t a PDF',
    body: () => 'Margin only works with PDF files. Save or export it as a PDF, then add that copy here.',
    primary: { action: 'replace', label: 'Add the PDF' },
    others: [REMOVE],
  },
  unknown: {
    status: 'cant-open',
    reason: 'Margin can’t open this file',
    fix: 'Add a new copy',
    title: 'Margin couldn’t open this file',
    body: () => 'Something in the file stopped Margin from reading it. Download it again, or save a fresh copy, then add that copy here.',
    primary: { action: 'replace', label: 'Add a new copy' },
    others: [REMOVE],
  },
};
