import type { PagePosition } from './questionRanges';
import type { RuleSet } from './types';
import type { TextLine } from './textLines';

const AUTO_PHRASES = ['end', 'end of paper', 'end of questions', 'answers', 'solutions', 'answer key'];

const undecorated = (text: string) =>
  text
    .replace(/[=\-—*_\s]+/gu, ' ')
    .trim()
    .toLowerCase();

const words = (text: string) =>
  text
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .toLowerCase();

export function findEndMarker(lines: TextLine[], after: PagePosition, setting: RuleSet['endMarker']): TextLine | null {
  if (setting.mode === 'none') return null;
  const bare = setting.mode === 'manual' ? words : undecorated;
  const phrases = setting.mode === 'manual' ? [words(setting.text)] : AUTO_PHRASES;
  if (!phrases[0]) return null;
  return (
    lines.find(
      (line) => (line.page > after.page || (line.page === after.page && line.top > after.top)) && phrases.includes(bare(line.text)),
    ) ?? null
  );
}
