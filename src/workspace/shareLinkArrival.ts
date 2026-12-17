import type { RuleSet } from '../engine';
import { decodeShareLink, isShareLink } from '../ruleSets/codec';
import { messageOf } from './words';

export type ShareLinkArrival =
  | { status: 'none' }
  | { status: 'shared'; ruleSet: RuleSet }
  | { status: 'broken'; message: string };

export interface PageAddress {
  href: string;
  replace(href: string): void;
}

export function forwardFromLanding(href: string): string | null {
  return isShareLink(href) ? '/app' + new URL(href).hash : null;
}

export async function receiveShareLink(address: PageAddress): Promise<ShareLinkArrival> {
  const link = address.href;
  if (!isShareLink(link)) return { status: 'none' };
  const withoutFragment = new URL(link);
  withoutFragment.hash = '';
  address.replace(withoutFragment.href);
  try {
    return { status: 'shared', ruleSet: await decodeShareLink(link) };
  } catch (e) {
    return { status: 'broken', message: messageOf(e) };
  }
}
