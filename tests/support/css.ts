import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export const root = join(__dirname, '..', '..');

export interface Stylesheet {
  path: string;
  css: string;
}

export interface CssRule {
  path: string;
  // Enclosing at-rule preludes, outermost first, e.g. ['@media (hover: hover)'].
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

// The global stylesheet that holds the design tokens.
export function globalStylesheet(): Stylesheet {
  const path = join(root, 'src', 'ui', 'app.css');
  return { path: relativePath(path), css: readFileSync(path, 'utf8') };
}

// The <style> block of every Svelte component under src.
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

export function withoutComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

// Splits a stylesheet into style rules, remembering the at-rules each one sits inside.
export function cssRules({ path, css }: Stylesheet): CssRule[] {
  const rules: CssRule[] = [];
  const stack: string[] = [];
  let text = '';
  for (const ch of withoutComments(css)) {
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

// Custom properties declared on :root in the global stylesheet.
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

// Relative luminance of a #rrggbb colour, per WCAG 2.2.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
