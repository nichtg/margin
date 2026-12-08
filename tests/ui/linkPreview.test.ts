import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BANNED_PHRASES, says } from '../support/bannedPhrases';
import { makeLinkPreview, LINK_PREVIEW_FILE } from '../../scripts/linkPreview';
import { decodePng } from '../../scripts/png';

const repo = join(import.meta.dirname, '..', '..');
const landingHtml = readFileSync(join(repo, 'index.html'), 'utf8');

function meta(key: string): string | undefined {
  const tag = [...landingHtml.matchAll(/<meta\b[^>]*>/g)].map((m) => m[0]).find((t) => t.includes(`"${key}"`));
  return tag?.match(/content="([^"]*)"/)?.[1];
}

describe('the landing page link preview', () => {
  it('titles the page', () => {
    expect(landingHtml).toMatch(/<title>Margin: room to work under every question<\/title>/);
    expect(meta('og:title')).toBe('Margin: room to work under every question');
  });

  it('says what Margin does in one line', () => {
    const description = meta('description');
    expect(description).toMatch(/^Margin turns .+\.$/);
    expect(meta('og:description')).toBe(description);
  });

  it.each(BANNED_PHRASES)('never says "%s" in the description', (phrase) => {
    expect(says(meta('description') ?? '', phrase)).toBe(false);
  });

  it('shows a 1200 by 630 picture from the site', () => {
    const image = new URL(meta('og:image') ?? '');
    expect(image.protocol).toBe('https:');
    expect(image.origin).toBe(new URL(meta('og:url') ?? '').origin);
    expect(image.pathname).toBe('/link-preview.png');
    expect(meta('og:image:width')).toBe('1200');
    expect(meta('og:image:height')).toBe('630');
    expect(meta('og:image:alt')).toBeTruthy();
  });

  it('asks for a large card in chats', () => {
    expect(meta('twitter:card')).toBe('summary_large_image');
  });
});

describe('the link preview picture', () => {
  const committed = decodePng(readFileSync(LINK_PREVIEW_FILE));

  it('is 1200 by 630 pixels', () => {
    expect([committed.width, committed.height]).toEqual([1200, 630]);
  });

  it('is what the script draws from the current landing paper (npm run link:preview redraws it)', () => {
    const drawn = makeLinkPreview();
    expect([drawn.width, drawn.height]).toEqual([committed.width, committed.height]);
    expect(Buffer.compare(drawn.pixels, committed.pixels), 'public/link-preview.png is stale: run npm run link:preview').toBe(0);
  });
});
