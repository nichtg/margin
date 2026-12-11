import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export const root = join(import.meta.dirname, '..', '..');

export interface Stylesheet {
  path: string;
  css: string;
}

export interface CssRule {
  path: string;
  atRules: string[];
  selector: string;
  body: string;
}

function filesUnder(dir: string, pattern: RegExp): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return filesUnder(path, pattern);
    return pattern.test(name) ? [path] : [];
  });
}

function relativePath(path: string): string {
  return relative(root, path).split(sep).join('/');
}

export function globalStylesheet(): Stylesheet {
  const path = join(root, 'src', 'ui', 'app.css');
  return { path: relativePath(path), css: readFileSync(path, 'utf8') };
}

export function componentSources(): { path: string; source: string }[] {
  return filesUnder(join(root, 'src'), /\.svelte$/).map((path) => ({ path: relativePath(path), source: readFileSync(path, 'utf8') }));
}

export function componentStylesheets(): Stylesheet[] {
  return filesUnder(join(root, 'src'), /\.svelte$/).flatMap((path) => {
    const source = readFileSync(path, 'utf8');
    const style = /<style[^>]*>([\s\S]*?)<\/style>/.exec(source);
    return style ? [{ path: relativePath(path), css: style[1] }] : [];
  });
}

export function allStylesheets(): Stylesheet[] {
  return [globalStylesheet(), ...componentStylesheets()];
}

export function cssRules({ path, css }: Stylesheet): CssRule[] {
  const rules: CssRule[] = [];
  const stack: string[] = [];
  let text = '';
  for (const ch of css) {
    if (ch === '{') {
      stack.push(text.trim());
      text = '';
    } else if (ch === '}') {
      const prelude = stack.pop() ?? '';
      if (!prelude.startsWith('@') && !/^(from|to|\d+%)/.test(prelude)) {
        rules.push({ path, atRules: stack.filter((s) => s.startsWith('@')), selector: prelude, body: text.trim() });
      }
      text = '';
    } else if (ch === ';' && stack.length === 0) {
      text = '';
    } else {
      text += ch;
    }
  }
  return rules;
}

export function rootTokens(): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const rule of cssRules(globalStylesheet())) {
    if (rule.selector !== ':root' || rule.atRules.length) continue;
    for (const [, name, value] of rule.body.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) tokens.set(name, value.trim());
  }
  return tokens;
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function channels(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function mix(a: string, b: string, weightOfA: number): string {
  const [ca, cb] = [a, b].map(channels);
  return `#${ca.map((c, i) => Math.round(c * weightOfA + cb[i] * (1 - weightOfA)).toString(16).padStart(2, '0')).join('')}`;
}
