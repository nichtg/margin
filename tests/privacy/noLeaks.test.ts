// Guards for ADR 0001 and ADR 0002: nothing about a student's files or Rule Sets
// leaves the device, and nothing about a Source PDF is kept after processing.
// The only traffic allowed is Cloudflare Web Analytics, which Cloudflare Pages
// injects at the edge, so no analytics code may appear in this repo either.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..', '..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|js|mjs|svelte|html)$/.test(name) ? [path] : [];
  });
}

const files = [...sourceFiles(join(root, 'src')), join(root, 'index.html')].map((path) => ({
  path: relative(root, path).split(sep).join('/'),
  code: readFileSync(path, 'utf8'),
}));

function offenders(pattern: RegExp): string[] {
  return files.filter((f) => pattern.test(f.code)).map((f) => f.path);
}

describe('nothing leaves the device', () => {
  it('scans the app source', () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it.each([
    ['fetch', /\bfetch\s*\(/],
    ['XMLHttpRequest', /\bXMLHttpRequest\b/],
    ['navigator.sendBeacon', /\bsendBeacon\b/],
    ['WebSocket', /\bWebSocket\b/],
    ['EventSource', /\bEventSource\b/],
    ['WebRTC', /\bRTCPeerConnection\b/],
  ])('app code never uses %s', (_name, pattern) => {
    expect(offenders(pattern)).toEqual([]);
  });

  it('loads no third-party scripts, styles, or analytics tags', () => {
    expect(offenders(/<(script|link|img|iframe)\b[^>]*\b(src|href)\s*=\s*["']?(https?:)?\/\//i)).toEqual([]);
    expect(offenders(/\bimport\s*\(\s*["']https?:/)).toEqual([]);
    expect(offenders(/cloudflareinsights|beacon\.min\.js|googletagmanager|gtag\(|plausible|posthog|sentry/i)).toEqual([]);
  });
});

describe('nothing about a Source PDF is kept', () => {
  // localStorage is allowed for the student's Rule Sets and the id of the Rule
  // Set used last (ADR 0002), and nothing else. Every other persistent store is off limits.
  it('keeps only Rule Sets and the last-used Rule Set id in localStorage', () => {
    const keys = files.flatMap((f) => [...f.code.matchAll(/['"`](margin\.[\w.]+)['"`]/g)].map((m) => m[1]));
    expect(new Set(keys)).toEqual(new Set(['margin.ruleSets', 'margin.lastRuleSet']));
    expect(offenders(/\blocalStorage\b/).sort()).toEqual(['src/ui/ruleSets/RuleSetPicker.svelte', 'src/ui/ruleSets/browserLibrary.ts'].sort());
  });

  it.each([
    ['sessionStorage', /\bsessionStorage\b/],
    ['IndexedDB', /\bindexedDB\b/],
    ['Cache Storage', /\bcaches\s*\./],
    ['service workers', /\bserviceWorker\b/],
    ['cookies', /\bdocument\.cookie\b/],
    ['the origin private file system', /\bgetDirectory\s*\(/],
  ])('app code never uses %s', (_name, pattern) => {
    expect(offenders(pattern)).toEqual([]);
  });
});
