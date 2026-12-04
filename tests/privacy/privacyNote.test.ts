import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import PrivacyNote from '../../src/ui/PrivacyNote.svelte';

function visibleText(html: string): string {
  return html.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

describe('privacy line under the drop area', () => {
  const text = visibleText(render(PrivacyNote).body);

  it('says, in one quiet line, that PDFs are never sent to us', () => {
    expect(text).toBe('Your PDFs are never sent to us.');
  });

  it('makes none of the claims Margin cannot back up', () => {
    expect(text).not.toMatch(/never leave your device|no upload|serverless/i);
  });
});
