import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import Landing from '../../src/ui/landing/Landing.svelte';
import { BANNED_PHRASES, says } from '../support/bannedPhrases';

const html = render(Landing).body;

const text = html
  .replace(/<!--.*?-->/gs, '')
  .replace(/<(script|style)\b.*?<\/\1>/gs, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;| /g, ' ')
  .replace(/&#39;|&apos;|[‘’]/g, "'")
  .replace(/&quot;|[“”]/g, '"')
  .replace(/‑/g, '-')
  .replace(/\s+/g, ' ')
  .trim();

describe('the landing page', () => {
  it('says what Margin does in the hero', () => {
    expect(text).toContain('Room to think, under every question.');
    expect(text).toContain('Turn past-year papers and tutorials into worksheets you can write on.');
    expect(text).toContain('Free, no account.');
  });

  it.each([
    ['Set up once per course, share it with your class.', 'A rule set teaches Margin how your school labels questions, and travels as a link.'],
    ['Space under every sub-part.', 'Ruled working space under each question and sub-part, ready to print or write on.'],
    ['A whole batch, one ZIP.', 'Up to 100 papers in one go, so a whole semester is one download.'],
    ['Never uploaded.', "Margin works on your PDFs right in your browser, so they're never sent to us."],
  ])('has the margin note "%s"', (title, body) => {
    expect(text).toContain(`${title} ${body}`);
  });

  it('says which papers work near the call to action', () => {
    expect(text).toContain('Papers with numbered questions work. Scans can be marked by hand.');
  });

  it('frames the editor as a safety net, not a likely fix', () => {
    expect(text).toContain('If Margin splits a question wrong, you can fix it.');
    expect(text).toContain("Optional. Margin never changes what's on the page itself.");
    expect(text).not.toContain('Margin got a question wrong');
    expect(text).not.toContain('The editor');
  });

  it('explains how it works in three steps, with Edit optional', () => {
    expect(text).toContain('Drop One paper or a whole folder of PDFs.');
    expect(text).toMatch(/Edit optional Fix any question Margin split wrong\./);
    expect(text).toContain('Download Print it, or write on it on your tablet.');
  });

  it.each([
    ['Is it free?', 'Yes. Margin is free and open source, and there is no account to make.'],
    [
      'Do my files get uploaded?',
      'No. Your PDFs are never sent to us: Margin works on them right in your browser. The site only counts visits, anonymously and without cookies.',
    ],
    [
      'Which papers work?',
      'Papers with numbered question labels, such as "Question 3" or "Q7". A rule set teaches Margin your school\'s format, and you can share it with a link.',
    ],
    [
      'What about scanned papers?',
      "Margin can't read the text on a scan, so it can't find the questions itself. You can still mark them by hand in the editor.",
    ],
  ])('answers "%s"', (question, answer) => {
    expect(text).toContain(`${question} ${answer}`);
  });

  it('shows a worksheet in use on a tablet and on A4, noting the student chooses the working space', () => {
    expect(text).toContain('On a tablet');
    expect(text).toContain('Printed on A4');
    expect(text).toContain('You choose how much working space you get');
  });

  it.each(BANNED_PHRASES)('never says "%s"', (phrase) => {
    expect(says(text, phrase)).toBe(false);
  });

  it('sends every call to action to the tool', () => {
    const ctas = [...html.matchAll(/<a\b[^>]*class="[^"]*\bbtn\b[^"]*"[^>]*>/g)].map((m) => m[0]);
    expect(ctas.length).toBeGreaterThanOrEqual(3);
    for (const cta of ctas) expect(cta).toContain('href="/app"');
  });

  it('offers a sample paper as a quiet link, not a call-to-action button', () => {
    const sample = html.match(/<a\s[^>]*>(?:(?!<\/a>).)*Try it with a sample paper(?:(?!<\/a>).)*<\/a>/s)?.[0] ?? '';
    expect(sample).toContain('href="/app#sample"');
    expect(sample).not.toMatch(/class="[^"]*\bbtn\b/);
  });

  it('has no drop zone and no file picker', () => {
    expect(html).not.toMatch(/type="file"/);
    expect(text.toLowerCase()).not.toMatch(/drop (your )?pdfs here|choose pdfs/);
  });

  it('says only "Margin" and links to the open-source code in the footer', () => {
    const footer = html.match(/<footer\b.*?<\/footer>/s)?.[0] ?? '';
    expect(footer).toMatch(/href="https:\/\/github\.com\/nichtg\/margin"/);
    expect(footer.replace(/<!--.*?-->|<[^>]+>/gs, ' ').replace(/\s+/g, ' ').trim()).toBe('Margin · Open source on GitHub');
  });
});
