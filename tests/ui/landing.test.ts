import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import Landing from '../../src/ui/landing/Landing.svelte';
import { SAMPLE_PAPER } from '../../src/ui/landing/links';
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
  ])('notes "%s" in the margin of the hero page', (title, body) => {
    expect(text).toContain(`${title} ${body}`);
  });

  it('shows no heading for the whole-worksheet notes and no feature cards', () => {
    expect(text).not.toContain('About the whole worksheet');
    expect(text).not.toContain('Space to work');
    expect(text).not.toContain('Fits your course');
  });

  it('explains how it works directly after the hero', () => {
    const firstHeading = html.match(/<h2\b[^>]*>(.*?)<\/h2>/s)?.[1];
    expect(firstHeading).toBe('How it works');
  });

  it('explains how it works in three steps, with Edit optional', () => {
    expect(text).toContain('Drop One paper or a whole folder of PDFs.');
    expect(text).toMatch(/Edit optional Fix any question Margin split wrong\./);
    expect(text).toContain('Download Print it, or write on it on your tablet.');
  });

  it('says a wrong split is fixable, with one verb-led row per fix', () => {
    const editor = html.match(/<section id="editor".*?<\/section>/s)?.[0] ?? '';
    expect(editor).toMatch(/aria-labelledby="editor-title"/);
    expect(editor).toMatch(/<h2 id="editor-title"[^>]*>Wrong split\? Fix it\.<\/h2>/);
    expect(text).toContain('Drag where a question starts or ends');
    expect(text).toContain('Merge or split sub-parts');
    expect(text).toContain("Discard anything that isn't a question");
    expect(text).not.toContain("Margin never changes what's on the page itself");
  });

  it('shows the worksheet ready to write on, printed or on a tablet', () => {
    expect(text).toContain(
      "Ready to write on Print it, or open it on a tablet. You choose how much room each question gets, and how it's ruled.",
    );
    expect(text).toContain('Printed on A4 Lined, a quarter page each.');
    expect(text).toContain('On a tablet Grid, half a page each.');
    expect(text.split('Printed on A4')).toHaveLength(2);
    expect(text.split('On a tablet Grid')).toHaveLength(2);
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
      "Margin can't read the text on a scan, so it can't find the questions itself. You can still mark them by hand in the question editor.",
    ],
  ])('answers "%s"', (question, answer) => {
    expect(text).toContain(`${question} ${answer}`);
  });

  it.each(BANNED_PHRASES)('never says "%s"', (phrase) => {
    expect(says(text, phrase)).toBe(false);
  });

  it('sends every call to action to the tool', () => {
    const ctas = [...html.matchAll(/<a\b[^>]*class="[^"]*\bbtn\b[^"]*"[^>]*>/g)].map((m) => m[0]);
    expect(ctas.length).toBeGreaterThanOrEqual(3);
    for (const cta of ctas) expect(cta).toContain('href="/app"');
  });

  it('offers the sample paper as a quiet link, not a call to action', () => {
    const sample = [...html.matchAll(/<a\b[^>]*>(.*?)<\/a>/gs)].find((m) => m[1].includes('Try it with a sample paper'));
    expect(sample?.[0]).toContain(`href="${SAMPLE_PAPER}"`);
    expect(sample?.[0]).not.toMatch(/class="[^"]*\bbtn\b/);
  });

  it('has no drop zone and no file picker', () => {
    expect(html).not.toMatch(/type="file"/);
    expect(text.toLowerCase()).not.toMatch(/drop (your )?pdfs here|choose pdfs/);
  });

  it('links to the open-source code in the footer', () => {
    const footer = html.match(/<footer\b.*?<\/footer>/s)?.[0] ?? '';
    expect(footer).toMatch(/href="https:\/\/github\.com\/nichtg\/margin"/);
  });

  describe('frame', () => {
    const textOf = (markup: string) => markup.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const nav = html.match(/<nav\b.*?<\/nav>/s)?.[0] ?? '';
    const links = [...nav.matchAll(/<a\b([^>]*)>(.*?)<\/a>/gs)].map(([, attrs, inner]) => ({ attrs, inner }));

    it('links the nav to Features, How it works and FAQ, then the tool', () => {
      expect(links.slice(0, 3).map((l) => textOf(l.inner))).toEqual(['Features', 'How it works', 'FAQ']);
      expect(links).toHaveLength(4);
      expect(links[3].attrs).toContain('href="/app"');
      const spoken = links[3].inner.replace(/<(\w+)[^>]*aria-hidden="true"[^>]*>.*?<\/\1>/gs, '');
      expect(textOf(spoken)).toBe('Make a worksheet');
    });

    it('closes with "Your next paper, with room to think." and a call to action', () => {
      const final = html.match(/<section\b[^>]*class="final\b.*?<\/section>/s)?.[0] ?? '';
      expect(textOf(final)).toBe('Your next paper, with room to think. Make a worksheet');
      expect(final).toContain('href="/app"');
    });

    it('says only "Margin · Open source on GitHub" in the footer', () => {
      const footer = html.match(/<footer\b.*?<\/footer>/s)?.[0] ?? '';
      expect(textOf(footer)).toBe('Margin · Open source on GitHub');
    });
  });
});
