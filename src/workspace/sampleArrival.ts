import type { PageAddress } from './shareLinkArrival';

export const SAMPLE_FRAGMENT = 'sample';

export function receiveSampleRequest(address: PageAddress): boolean {
  const url = new URL(address.href);
  if (url.hash !== `#${SAMPLE_FRAGMENT}`) return false;
  url.hash = '';
  address.replace(url.href);
  return true;
}
