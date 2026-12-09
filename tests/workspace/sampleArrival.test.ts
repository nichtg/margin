import { describe, expect, it } from 'vitest';
import { forwardFromLanding, receiveSampleRequest, receiveShareLink } from '../../src/workspace';
import { SAMPLE_PAPER } from '../../src/ui/landing/links';

function addressAt(href: string) {
  const replaced: string[] = [];
  return { href, replaced, replace: (url: string) => void replaced.push(url) };
}

describe('opening the tool at the sample address', () => {
  it('asks for the sample paper and clears the fragment, so a reload does not ask again', () => {
    const address = addressAt(`https://margin.example${SAMPLE_PAPER}`);

    expect(receiveSampleRequest(address)).toBe(true);
    expect(address.replaced).toEqual(['https://margin.example/app']);
  });

  it('keeps the rest of the address when it clears the fragment', () => {
    const address = addressAt('https://margin.example/app?x=1#sample');

    expect(receiveSampleRequest(address)).toBe(true);
    expect(address.replaced).toEqual(['https://margin.example/app?x=1']);
  });

  it.each(['https://margin.example/app', 'https://margin.example/app#faq', 'https://margin.example/app#rule-set=1abc', 'https://margin.example/app#samples'])(
    'does not ask for it at %s',
    (href) => {
      const address = addressAt(href);

      expect(receiveSampleRequest(address)).toBe(false);
      expect(address.replaced).toEqual([]);
    },
  );

  it('is never taken for a Share Link', async () => {
    const address = addressAt(`https://margin.example${SAMPLE_PAPER}`);

    expect(await receiveShareLink(address)).toEqual({ status: 'none' });
    expect(address.replaced).toEqual([]);
  });

  it('is left alone by the landing page, which forwards only Share Links', () => {
    expect(forwardFromLanding(`https://margin.example/${SAMPLE_PAPER.slice(SAMPLE_PAPER.indexOf('#'))}`)).toBeNull();
  });
});
