import { describe, expect, it } from 'vitest';
import { receiveSampleRequest } from '../../src/workspace';

function addressAt(href: string) {
  const replaced: string[] = [];
  return { href, replaced, replace: (url: string) => void replaced.push(url) };
}

describe('opening the tool at the sample address', () => {
  it('asks for the sample paper and clears the fragment, so a reload does not ask again', () => {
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
});
