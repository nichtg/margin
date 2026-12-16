import type { WorkingSpaceAmount } from '../engine';
import { WORKING_SPACE_WORDS } from '../ruleSets/workingSpaceWords';

export { WORKING_SPACE_WORDS };

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export type PaperStatus = 'ready' | 'finding' | 'needs-check' | 'cant-open';

export type DotClass = '' | 'busy' | 'warn' | 'bad';

export const STATUS_WORDS: Record<PaperStatus, { label: string; count: (n: number) => string; dot: DotClass }> = {
  ready: { label: 'Ready', count: (n) => `${n} ready`, dot: '' },
  finding: { label: 'Finding questions', count: (n) => `${n} finding questions`, dot: 'busy' },
  'needs-check': { label: 'Needs a check', count: (n) => `${plural(n, 'needs', 'need')} a check`, dot: 'warn' },
  'cant-open': { label: 'Can’t open', count: (n) => `${n} can’t open`, dot: 'bad' },
};

export type RowStatus = 'waiting' | 'working' | 'ready' | 'worksheet-needs-check' | 'needs-check' | 'cant-open';

export const ROW_STATUSES: Record<RowStatus, { status: PaperStatus; label: string; dot: DotClass }> = {
  waiting: shown('finding'),
  working: shown('finding'),
  ready: shown('ready'),
  'worksheet-needs-check': shown('needs-check'),
  'needs-check': shown('needs-check'),
  'cant-open': shown('cant-open'),
};

function shown(status: PaperStatus) {
  return { status, label: STATUS_WORDS[status].label, dot: STATUS_WORDS[status].dot };
}

export const LOOKS_RIGHT = {
  label: 'Looks right',
  hint: 'Look over the worksheet. If its questions are right, mark it ready to download.',
};

export const EDGE_WORDS = {
  ends: (name: string) => `${name} ends`,
  starts: (name: string) => `${name} starts`,
  start: (name: string, above: string | null) => `Start of ${name}${above ? `, end of ${above}` : ''}`,
  end: (name: string, below: string | null) => `End of ${name}${below ? `, start of ${below}` : ''}`,
};

const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]);

export const JOIN_WORDS = {
  removes: (names: string[]) => `Removes ${listed(names)}`,
  removed: (names: string[]) => `Removed ${listed(names)} as ${names.length > 1 ? 'questions' : 'a question'}.`,
};

export const MARK_DONE = { label: 'Done', name: 'Done marking questions' };

export const NO_WORKSHEET_YET = 'No worksheet yet. Mark the questions first.';

export type Failure = 'unreadable' | 'no-questions' | 'password' | 'damaged' | 'not-pdf' | 'unknown';

export type FailureAction = 'mark' | 'replace' | 'other-rule-set' | 'remove';

export interface FailureWords {
  status: 'needs-check' | 'cant-open';
  reason: string;
  fix: string;
  title: string;
  body: (ruleSetName: string) => string;
  primary: { action: FailureAction; label: string };
  others: { action: FailureAction; label: string }[];
}

const REMOVE = { action: 'remove', label: 'Remove from batch' } as const;

export const FAILURES: Record<Failure, FailureWords> = {
  unreadable: {
    status: 'needs-check',
    reason: 'No text Margin can read.',
    fix: 'Mark the questions by hand.',
    title: 'This paper is a scan',
    body: () => 'Its pages are pictures, so there is no text for Margin to read. Mark the questions yourself and Margin adds the working space.',
    primary: { action: 'mark', label: 'Mark questions' },
    others: [REMOVE],
  },
  'no-questions': {
    status: 'needs-check',
    reason: 'No questions found',
    fix: 'Mark them in the question editor',
    title: 'Margin couldn’t find questions',
    body: (ruleSetName) =>
      `None of the text matched the labels in ${ruleSetName}. Mark the questions yourself in the question editor, or try a rule set that fits this paper.`,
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

const papersWord = (n: number) => plural(n, 'paper', 'papers');

export function rerunMessage(papers: number, ruleSetName: string, newWorkingSpace: WorkingSpaceAmount | null): string {
  const sentences = [`Running ${papersWord(papers)} again with ${ruleSetName}.`];
  if (newWorkingSpace) sentences.push(`Working space is now ${WORKING_SPACE_WORDS[newWorkingSpace]}.`);
  return sentences.join(' ');
}

export function startOverWords(papers: number, withEdits: boolean): string[] {
  return [`This clears ${papersWord(papers)}${withEdits ? ' and your edits' : ''}.`, 'Download your worksheets first to keep them.'];
}

export function downloadCaption(worksheets: number): string {
  if (worksheets === 0) return 'Nothing to download yet.';
  return worksheets === 1 ? '1 worksheet as a PDF.' : `${worksheets} worksheets as a ZIP.`;
}
