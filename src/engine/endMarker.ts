import type { PagePosition } from './questionRanges';
import type { RuleSet } from './types';
import type { TextLine } from './textLines';

/** Phrases that end the last Question in Auto mode, compared after `bare`. */
const AUTO_PHRASES = ['end', 'end of paper', 'end of questions', 'answers', 'solutions', 'answer key'];

/** A line's text without decoration characters, spacing or case. */
const bare = (text: string) =>
  text
    .replace(/[=\-—*_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/**
 * The first line after `after` that, standing alone on its line once
 * decoration is ignored, is one of the End Marker phrases.
 * Lines must be in reading order.
 */
export function findEndMarker(lines: TextLine[], after: PagePosition, setting: RuleSet['endMarker']): TextLine | null {
  if (setting.mode === 'none') return null;
  const phrases = setting.mode === 'manual' ? [bare(setting.text)] : AUTO_PHRASES;
  return (
    lines.find(
      (line) => (line.page > after.page || (line.page === after.page && line.top > after.top)) && phrases.includes(bare(line.text)),
    ) ?? null
  );
}
