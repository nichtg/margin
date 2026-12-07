// What happens when Margin is opened from a Share Link: forwarding from the landing page,
// then decoding the Rule Set and clearing it from the address bar.
import type { RuleSet } from '../engine';
import { decodeShareLink, isShareLink } from '../ruleSets/codec';

// The Rule Set a page was opened with, ready for the import dialog.
export type ShareLinkArrival =
  | { status: 'none' }
  | { status: 'shared'; ruleSet: RuleSet }
  | { status: 'broken'; message: string };

// The page's address, and a way to rewrite it without reloading.
export interface PageAddress {
  href: string;
  replace(href: string): void;
}

// The tool's address for a Share Link opened on the landing page, or null to stay there.
export function forwardFromLanding(href: string): string | null {
  return isShareLink(href) ? '/app' + new URL(href).hash : null;
}

// Decodes a Share Link in the address, then drops it from the address bar so a reload doesn't offer it again.
export async function receiveShareLink(address: PageAddress): Promise<ShareLinkArrival> {
  const link = address.href;
  if (!isShareLink(link)) return { status: 'none' };
  const withoutFragment = new URL(link);
  withoutFragment.hash = '';
  address.replace(withoutFragment.href);
  try {
    return { status: 'shared', ruleSet: await decodeShareLink(link) };
  } catch (e) {
    return { status: 'broken', message: e instanceof Error ? e.message : String(e) };
  }
}
