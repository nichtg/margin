import { STATUS_WORDS, type RowStatus } from '../../workspace';

// The status dot's colour class: amber needs the student, red only for files Margin can't open.
export function dotClass(status: RowStatus): string {
  if (status === 'waiting') return 'wait';
  if (status === 'working') return 'busy';
  if (status === 'cant-open') return 'bad';
  if (status === 'to-check' || status === 'ready-with-warnings') return 'warn';
  return '';
}

// What the dot means, for screen readers.
export function dotLabel(status: RowStatus): string {
  if (status === 'waiting') return 'Waiting';
  if (status === 'working') return 'Working';
  if (status === 'ready-with-warnings') return `${STATUS_WORDS.ready.heading}, with a warning`;
  return STATUS_WORDS[status].heading;
}
