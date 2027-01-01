import type { RuleSet } from '../engine';
import { isRecord, ruleSetShapeErrors } from './shape';
import { validateRuleSet } from './validate';

export class RuleSetDecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RuleSetDecodeError';
  }
}

export const CURRENT_FORMAT_VERSION = 1;

export const canonicalJson = (value: unknown): string =>
  JSON.stringify(value, (_, value: unknown) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)))
      : value,
  );

export const sameRuleSet = (a: RuleSet, b: RuleSet): boolean => canonicalJson(a) === canonicalJson(b);

const migrations: Record<number, (old: Record<string, unknown>) => Record<string, unknown>> = {};

const FRAGMENT_KEY = 'rule-set=';
const CODEC_DEFLATE_BASE64URL = '1';

export async function encodeShareLink(ruleSet: RuleSet, base: string = currentPage()): Promise<string> {
  const url = new URL(base);
  const packed = await deflateRaw(JSON.stringify(ruleSet));
  url.hash = FRAGMENT_KEY + CODEC_DEFLATE_BASE64URL + toBase64Url(packed);
  return url.href;
}

const fragmentOf = (link: string) => (link.includes('#') ? link.slice(link.indexOf('#') + 1) : '');

export function isShareLink(link: string): boolean {
  return fragmentOf(link).startsWith(FRAGMENT_KEY);
}

export async function decodeShareLink(link: string): Promise<RuleSet> {
  const hash = fragmentOf(link);
  if (!isShareLink(link)) {
    throw new RuleSetDecodeError("This isn't a Margin share link: it carries no rule set.");
  }
  const tagged = hash.slice(FRAGMENT_KEY.length);
  if (tagged[0] !== CODEC_DEFLATE_BASE64URL) {
    throw new RuleSetDecodeError(
      'This share link was made by a newer version of Margin, or is broken. Reload Margin and try again, or ask for a new link.',
    );
  }
  let json: unknown;
  try {
    json = JSON.parse(await inflateRaw(fromBase64Url(tagged.slice(1))));
  } catch {
    throw new RuleSetDecodeError('This share link is broken or incomplete. Check that you copied all of it, or ask for a new one.');
  }
  return toRuleSet(json);
}

function currentPage(): string {
  const url = new URL(location.href);
  url.hash = '';
  return url.href;
}

async function deflateRaw(text: string): Promise<Uint8Array> {
  const stream = new Response(text).body!.pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function inflateRaw(bytes: Uint8Array): Promise<string> {
  const stream = new Response(bytes as BodyInit).body!.pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text();
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

export function toFile(ruleSet: RuleSet): string {
  return JSON.stringify(ruleSet, null, 2) + '\n';
}

export function fromFile(text: string): RuleSet {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new RuleSetDecodeError(NOT_MARGIN);
  }
  return toRuleSet(json);
}

export async function fromAny(input: string): Promise<RuleSet> {
  const text = input.trim();
  if (!text) throw new RuleSetDecodeError('Paste a share link or the contents of a rule set file.');
  if (text.startsWith('{')) return fromFile(text);
  if (/^https?:\/\//i.test(text) || text.includes('#' + FRAGMENT_KEY)) return decodeShareLink(text);
  throw new RuleSetDecodeError(NOT_MARGIN);
}

const NOT_MARGIN ="This isn't a Margin rule set. Choose a .margin.json file, or paste a share link or a rule set file's contents.";

function toRuleSet(json: unknown): RuleSet {
  if (!isRecord(json) || !Number.isInteger(json.formatVersion) || (json.formatVersion as number) < 1) {
    throw new RuleSetDecodeError(NOT_MARGIN);
  }
  if ((json.formatVersion as number) > CURRENT_FORMAT_VERSION) {
    throw new RuleSetDecodeError(
      'This rule set was made by a newer version of Margin. Reload Margin to get the latest version, then try again.',
    );
  }
  let current = json;
  for (let v = json.formatVersion as number; v < CURRENT_FORMAT_VERSION; v++) {
    current = { ...migrations[v](current), formatVersion: v + 1 };
  }
  const shapeErrors = ruleSetShapeErrors(current);
  if (shapeErrors.length) throw unusable(shapeErrors.map((p) => p.message));
  const ruleSet = current as unknown as RuleSet;
  const errors = validateRuleSet(ruleSet);
  if (errors.length) throw unusable(errors.map((p) => p.message));
  return ruleSet;
}

const unusable = (messages: string[]) =>
  new RuleSetDecodeError(`This rule set is damaged and can't be used. ${messages.join(' ')}`);

export function ruleSetFileName(ruleSet: RuleSet): string {
  const safe = ruleSet.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').trim().replace(/\.+$/, '');
  return `${safe || 'Rule set'}.margin.json`;
}
