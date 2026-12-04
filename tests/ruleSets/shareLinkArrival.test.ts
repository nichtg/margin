import { describe, expect, it } from 'vitest';
import { encodeShareLink } from '../../src/ruleSets/codec';
import { forwardFromLanding, receiveShareLink } from '../../src/ruleSets/shareLinkArrival';
import { starterRuleSets } from '../../src/ruleSets/starters';

const [starter] = starterRuleSets;

// A page address that records what the model writes back to the address bar.
function addressAt(href: string) {
  const replaced: string[] = [];
  return { href, replaced, replace: (url: string) => void replaced.push(url) };
}

describe('opening Margin with a Share Link', () => {
  it('offers the shared Rule Set for import and clears the fragment', async () => {
    const address = addressAt(await encodeShareLink(starter, 'https://margin.example/app?x=1'));

    expect(await receiveShareLink(address)).toEqual({ status: 'shared', ruleSet: starter });
    expect(address.replaced).toEqual(['https://margin.example/app?x=1']);
  });

  it('explains a broken Share Link and still clears the fragment', async () => {
    const address = addressAt('https://margin.example/app#rule-set=1not-a-rule-set');

    const arrival = await receiveShareLink(address);

    expect(arrival.status).toBe('broken');
    expect(arrival.status === 'broken' && arrival.message).toMatch(/broken or incomplete/);
    expect(address.replaced).toEqual(['https://margin.example/app']);
  });

  it('leaves an address without a Share Link alone', async () => {
    const address = addressAt('https://margin.example/app#faq');

    expect(await receiveShareLink(address)).toEqual({ status: 'none' });
    expect(address.replaced).toEqual([]);
  });
});

describe('a Share Link that points at the landing page', () => {
  it('is forwarded to the tool with its fragment', async () => {
    const link = await encodeShareLink(starter, 'https://margin.example/');

    expect(forwardFromLanding(link)).toBe('/app' + link.slice(link.indexOf('#')));
  });

  it.each(['https://margin.example/', 'https://margin.example/#how-it-works', 'https://margin.example/?rule-set=1abc'])(
    'keeps %s on the landing page',
    (href) => {
      expect(forwardFromLanding(href)).toBeNull();
    },
  );
});
