import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { hex } from '../../scripts/raster';
import { relativePath, root, type Stylesheet, globalStylesheet } from '../../scripts/stylesheet';

export { cssRules, globalStylesheet, root, rootTokens, type CssRule, type Stylesheet } from '../../scripts/stylesheet';

function filesUnder(dir: string, pattern: RegExp): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return filesUnder(path, pattern);
    return pattern.test(name) ? [path] : [];
  });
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

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(colour: string): number {
  const [r, g, b] = hex(colour);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function mix(a: string, b: string, weightOfA: number): string {
  const [ca, cb] = [hex(a), hex(b)];
  return `#${ca.map((c, i) => Math.round(c * weightOfA + cb[i] * (1 - weightOfA)).toString(16).padStart(2, '0')).join('')}`;
}
