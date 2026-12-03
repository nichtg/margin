import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import PrivacyNote from '../../src/ui/PrivacyNote.svelte';

function visibleText(html: string): string {
  return html.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

describe('privacy statement on the main page', () => {
  const text = visibleText(render(PrivacyNote).body);

  it('says Source PDFs never leave the device', () => {
    expect(text).toMatch(/never leave your device/i);
  });

  it('says nothing is kept after processing', () => {
    expect(text).toMatch(/nothing is kept after processing/i);
  });

  it('describes the only analytics accurately: cookie-free page views, nothing about files or Rule Sets', () => {
    expect(text).toMatch(/Cloudflare Web Analytics/);
    expect(text).toMatch(/no cookies/i);
    expect(text).toMatch(/page views/i);
    expect(text).toMatch(/nothing about your files or Rule Sets is recorded or sent/i);
  });
});
