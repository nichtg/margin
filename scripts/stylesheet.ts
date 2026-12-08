import { readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export const root = join(import.meta.dirname, '..');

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

export function relativePath(path: string): string {
  return relative(root, path).split(sep).join('/');
}

export function globalStylesheet(): Stylesheet {
  const path = join(root, 'src', 'ui', 'app.css');
  return { path: relativePath(path), css: readFileSync(path, 'utf8') };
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
