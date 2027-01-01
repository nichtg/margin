import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MEDIA } from '../../src/ui/breakpoints';
import { allStylesheets, componentSources, componentStylesheets, contrast, type CssRule, cssRules, globalStylesheet, mix, root, rootTokens } from '../support/css';

const tokens = rootTokens();

function colour(name: string): string {
  const value = tokens.get(name);
  const alias = /^var\((--[\w-]+)\)$/.exec(value ?? '');
  if (alias) return colour(alias[1]);
  expect(value, `${name} is a #rrggbb colour token`).toMatch(/^#[0-9a-f]{6}$/i);
  return value!;
}

function mixed(top: string, under: string, amount: number): string {
  const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [a, b] = [channels(top), channels(under)];
  return `#${a.map((c, i) => Math.round(c * amount + b[i] * (1 - amount)).toString(16).padStart(2, '0')).join('')}`;
}

const surfaces = ['--bg', '--surface', '--raised', '--sunken', '--paper'];

function pairs(foregrounds: string[], backgrounds: string[]): [string, string][] {
  return foregrounds.flatMap((fg) => backgrounds.map((bg): [string, string] => [fg, bg]));
}

describe('colour tokens meet WCAG 2.2 AA contrast', () => {
  it.each([
    ...pairs(['--ink', '--ink-2', '--muted', '--danger', '--warn-ink', '--ok'], surfaces),
    ['--accent-ink', '--accent'],
    ['--accent-ink', '--accent-hover'],
    ['--btn-ink', '--btn-bg'],
    ['--btn-ink', '--btn-bg-hover'],
    ['--danger', '--danger-soft'],
    ['--warn-ink', '--warn-soft'],
    ['--ink', '--highlight'],
    ['--placeholder', '--paper'],
  ])('text in %s on %s reaches 4.5:1', (fg, bg) => {
    expect(contrast(colour(fg), colour(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it('text in --ink on the headline highlighter (a 56-62% Highlighter Yellow wash over --bg) reaches 4.5:1', () => {
    for (const wash of [0.56, 0.62]) {
      expect(contrast(colour('--ink'), mixed(colour('--highlight'), colour('--bg'), wash))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(pairs(['--control', '--accent', '--btn-bg', '--ok', '--warn', '--danger'], surfaces))(
    'control boundary or status mark in %s on %s reaches 3:1',
    (fg, bg) => {
      expect(contrast(colour(fg), colour(bg))).toBeGreaterThanOrEqual(3);
    },
  );
});

describe('design tokens', () => {
  it('space everything on an 8px scale', () => {
    const spacing = [...tokens].filter(([name]) => name.startsWith('--space-'));
    expect(spacing.length).toBeGreaterThanOrEqual(6);
    for (const [name, value] of spacing) {
      const step = name.slice('--space-'.length);
      expect(value, name).toBe(step === 'half' ? '4px' : `${Number(step) * 8}px`);
    }
  });

  it.each([
    ['radii', /^--radius/],
    ['elevation', /^--e\d$/],
    ['motion durations', /^--(fast|base|slow)$/],
    ['motion easings', /^--ease-/],
    ['fonts', /^--font-/],
  ])('include %s', (_kind, pattern) => {
    expect([...tokens.keys()].filter((name) => pattern.test(name)).length).toBeGreaterThanOrEqual(2);
  });

  it('use only system fonts', () => {
    for (const font of ['--font-ui', '--font-display']) expect(tokens.get(font)).toMatch(/(sans-)?serif$/);
    for (const { path, css } of allStylesheets()) {
      expect(css, path).not.toMatch(/@font-face|@import/);
    }
  });
});

const hardCodedColour =
  /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|:\s*[^;]*\b(white|black|red|green|blue|gr[ae]y|orange|yellow|purple|pink|brown)\b/i;

describe('stylesheets', () => {
  it.each(allStylesheets().map((s) => [s.path, s]))('%s has no comments', (_path, sheet) => {
    expect(sheet.css.match(/\/\*[\s\S]*?\*\//g) ?? []).toEqual([]);
  });
});

describe('components', () => {
  it.each(componentStylesheets().map((s) => [s.path, s]))('%s takes every colour from a token', (_path, sheet) => {
    const lines = sheet.css.split('\n');
    expect(lines.filter((line) => hardCodedColour.test(line)).map((l) => l.trim())).toEqual([]);
  });
});

describe('interaction styles', () => {
  const rules = allStylesheets().flatMap(cssRules);

  it('apply hover styles only on devices that can hover', () => {
    const unguarded = rules.filter(
      (r) => r.selector.includes(':hover') && !r.atRules.some((a) => /\(hover:\s*hover\)/.test(a)),
    );
    expect(unguarded.map((r) => `${r.path}: ${r.selector}`)).toEqual([]);
  });

  it('give every control a visible focus ring', () => {
    const global = rules.find((r) => r.path === 'src/ui/app.css' && r.selector === ':focus-visible');
    expect(global?.body).toMatch(/outline:\s*2px solid var\(--accent\)/);
    const removed = rules.filter((r) => /outline:\s*(none|0)\b/.test(r.body));
    expect(removed.map((r) => `${r.path}: ${r.selector}`)).toEqual([]);
  });

  it('turn off non-essential motion when the student prefers reduced motion', () => {
    const reduced = rules.filter((r) => r.atRules.some((a) => /prefers-reduced-motion:\s*reduce/.test(a)));
    const everything = reduced.find((r) => r.selector.startsWith('*'));
    expect(everything?.body).toMatch(/transition-duration:\s*1ms !important/);
    expect(everything?.body).toMatch(/animation-iteration-count:\s*1 !important/);
  });
});

function declarations(rule: CssRule, property: string): string[] {
  return [...rule.body.matchAll(new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`, 'g'))].map((m) => m[1].trim());
}

function shadowLayers(value: string): string[] {
  const layers = [''];
  let depth = 0;
  for (const ch of value) {
    depth += ch === '(' ? 1 : ch === ')' ? -1 : 0;
    if (ch === ',' && depth === 0) layers.push('');
    else layers[layers.length - 1] += ch;
  }
  return layers.map((layer) => layer.trim());
}

function fills(rule: CssRule): string[] {
  return [...declarations(rule, 'background'), ...declarations(rule, 'background-color')];
}

describe('the tool\'s main buttons are Graphite', () => {
  const toolRules = allStylesheets()
    .filter((s) => !s.path.startsWith('src/ui/landing/'))
    .flatMap(cssRules);
  const mainButtonFills = toolRules
    .filter((r) => r.selector.split(',').every((part) => /\.btn\b/.test(part)) && !/\.btn(:disabled|\[aria-disabled)|\.danger/.test(r.selector))
    .flatMap((r) => fills(r).map((fill) => ({ selector: r.selector, fill })));

  it('rest on a solid Graphite fill with Cover Cream text', () => {
    const resting = toolRules.find((r) => r.path === 'src/ui/app.css' && r.selector === '.btn' && fills(r).length > 0)!;
    expect(fills(resting)).toEqual(['var(--btn-bg)']);
    expect(declarations(resting, 'color')).toEqual(['var(--btn-ink)']);
    expect(tokens.get('--btn-bg')).toBe('var(--ink-2)');
  });

  it('take every fill, at rest, hovered or pressed, from Graphite and never from the old black', () => {
    expect(mainButtonFills.filter(({ fill }) => !/^var\(--btn-bg(-hover)?\)$/.test(fill))).toEqual([]);
  });
});

describe('the tool\'s buttons rest flat, on a pressed-paper edge', () => {
  const PRESSED_PAPER_EDGE = /^0 2px 0 /;
  const edge = (shadow: string) => shadowLayers(shadow).find((layer) => PRESSED_PAPER_EDGE.test(layer) || layer === 'var(--press-edge)');
  const toolRules = allStylesheets()
    .filter((s) => !s.path.startsWith('src/ui/landing/'))
    .flatMap(cssRules);
  const resting = (selector: string) =>
    toolRules.find((r) => r.selector.replace(/\s+/g, ' ') === selector && !r.atRules.length && declarations(r, 'box-shadow').length > 0);

  it('keeps the press edge in one token, two pixels of Rule Strong below the button', () => {
    expect(tokens.get('--press-edge')).toBe('0 2px 0 var(--line-strong)');
  });

  it.each(['button, .btn', '.btn', 'button.danger', ':global(.chip)'])('%s casts no elevation at rest, only the press edge', (selector) => {
    const [shadow] = declarations(resting(selector)!, 'box-shadow');
    expect(shadow).not.toMatch(/var\(--e\d\)/);
    expect(edge(shadow), shadow).toBeDefined();
  });

  it('draws the main button\'s edge in Notebook Ink and the destructive button\'s in rust', () => {
    expect(edge(declarations(resting('.btn')!, 'box-shadow')[0])).toBe('0 2px 0 var(--btn-edge)');
    expect(edge(declarations(resting('button.danger')!, 'box-shadow')[0])).toMatch(/^0 2px 0 color-mix\(in srgb, var\(--danger\)/);
  });
});

describe('the rule set editor\'s controls', () => {
  const BLACK_FILL = /var\(--accent(-hover)?\)/;
  const EDITOR_CONTROLS = /\.f-toggles|\.f-seg|\.view-switch|\.key\b/;
  const blackFills = (rules: CssRule[]) =>
    rules.flatMap((r) => fills(r).filter((fill) => BLACK_FILL.test(fill)).map((fill) => `${r.path} ${r.selector}: ${fill}`));

  it('fill nothing black but Done and the cover page switch when on', () => {
    const shared = cssRules(globalStylesheet()).filter((r) => EDITOR_CONTROLS.test(r.selector));
    const own = componentStylesheets()
      .filter((s) => s.path.startsWith('src/ui/ruleSets/'))
      .flatMap(cssRules)
      .filter((r) => !/^\.tag\b/.test(r.selector));
    expect(blackFills([...shared, ...own])).toEqual([]);
  });

  it('have one solid main button, Done', () => {
    const mainButtons = componentSources()
      .filter((c) => c.path.startsWith('src/ui/ruleSets/'))
      .flatMap((c) => [...c.source.matchAll(/<(button|a)\b[^>]*\bclass(?:="(?:[^"]*\s)?|:)btn\b[\s\S]*?<\/\1>/g)].map(([markup]) => markup.replace(/<[^>]*>/g, '').trim()));
    expect(mainButtons).toEqual(['Done']);
  });
});

describe('selected controls are easy on the eyes', () => {
  const shared = cssRules(globalStylesheet());
  const component = (path: string) => cssRules(componentStylesheets().find((s) => s.path === path)!);
  const selectors = (rule: CssRule) => rule.selector.split(/,\s*(?![^(]*\))/).map((part) => part.trim());

  function styleOf(rules: CssRule[], selector: string, property: string): string | undefined {
    return rules
      .filter((r) => selectors(r).includes(selector) && !r.atRules.some((a) => /width|reduced-motion/.test(a)))
      .flatMap((r) => declarations(r, property))
      .at(-1)
      ?.replace(/\s+/g, ' ');
  }

  const SELECTED_KEYS = [".key[aria-checked='true']", ".f-toggles button[aria-pressed='true']"];

  it.each(SELECTED_KEYS.flatMap((key) => [key, `${key}:hover:not(:disabled)`]))('%s is pale ribbon in a 1px Graphite outline, 2px lower', (selector) => {
    expect(styleOf(shared, selector, 'background')).toBe('var(--selected)');
    expect(styleOf(shared, selector, 'border-color')).toBe('var(--control)');
    expect(styleOf(shared, selector, 'box-shadow')).toBe('none');
    expect(styleOf(shared, selector, 'transform')).toBe('translateY(2px)');
  });

  it.each(SELECTED_KEYS)('%s keeps ink text at the weight of its neighbours', (selector) => {
    expect(styleOf(shared, selector, 'color')).toBe('var(--ink)');
    expect(styleOf(shared, selector, 'font-weight')).toBeUndefined();
  });

  it('mixes the pale ribbon from 55% Ribbon Wash in Raised Sheet, readable and edged at 3:1', () => {
    expect(tokens.get('--selected')).toBe('color-mix(in srgb, var(--accent-soft) 55%, var(--raised))');
    const paleRibbon = mix(colour('--accent-soft'), colour('--raised'), 0.55);
    expect(contrast(colour('--ink'), paleRibbon)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colour('--control'), paleRibbon)).toBeGreaterThanOrEqual(3);
  });

  it.each([".f-seg button[aria-checked='true']", ".view-switch button[aria-pressed='true']"])('%s is Raised Sheet ringed in Ruled Edge', (selector) => {
    expect(styleOf(shared, selector, 'background')).toBe('var(--raised)');
    expect(styleOf(shared, selector, 'color')).toBe('var(--ink)');
    expect(styleOf(shared, selector, 'box-shadow')).toBe('0 0 0 1px var(--line-strong)');
  });

  it('fits each view switch option to its label, 12px either side and 2px apart', () => {
    expect(styleOf(shared, '.view-switch', 'gap')).toBe('2px');
    expect(styleOf(shared, '.view-switch', 'grid-auto-columns')).toBeUndefined();
    expect(styleOf(shared, '.view-switch button', 'padding')).toBe('0 12px');
  });

  it.each([
    ['src/ui/editor/QuestionPanel.svelte', '.act.on'],
    ['src/ui/editor/QuestionPanel.svelte', '.act.on:hover:not(:disabled)'],
    ['src/ui/editor/QuestionDock.svelte', '.seg .act.on'],
  ])('outlines a pressed tool in Graphite in %s %s', (path, pressed) => {
    expect(tokens.get('--pressed-tool')).toBe('inset 0 0 0 1px var(--control), var(--inset)');
    expect(styleOf(component(path), pressed, 'box-shadow')).toBe('var(--pressed-tool)');
  });

  it('keeps the preview\'s paper picker flat, darkening only its outline on hover', () => {
    const picker = component('src/ui/ruleSets/PreviewPicker.svelte');
    expect(styleOf(picker, '.ppick', 'box-shadow')).toBeUndefined();
    const hovered = picker.find((r) => r.selector === '.ppick:hover')!;
    expect(hovered.body).toBe('border-color: var(--control);');
  });
});

describe('the tool\'s breakpoints', () => {
  const named = new Set<string>(Object.values(MEDIA));
  const toolSheets = allStylesheets().filter((s) => !s.path.startsWith('src/ui/landing/'));
  const widthFeature = /\((?:min-|max-)?width\b[^)]*\)/g;

  it('are the named ones in breakpoints.ts, in every stylesheet', () => {
    const unnamed = toolSheets
      .flatMap(cssRules)
      .flatMap((r) => r.atRules.filter((a) => a.startsWith('@media')).flatMap((a) => a.match(widthFeature) ?? []).map((feature) => `${r.path}: ${feature}`))
      .filter((entry) => !named.has(entry.slice(entry.indexOf(': ') + 2)));
    expect([...new Set(unnamed)]).toEqual([]);
  });

  it('are read in scripts from breakpoints.ts, never written out', () => {
    const written = componentSources()
      .filter((c) => !c.path.startsWith('src/ui/landing/') && /new MediaQuery\(\s*['"`]/.test(c.source))
      .map((c) => c.path);
    expect(written).toEqual([]);
  });
});

describe('generated text in the tool', () => {
  const toolRules = allStylesheets()
    .filter((s) => !s.path.startsWith('src/ui/landing/'))
    .flatMap(cssRules);

  it('reads as nothing to screen readers, so they get the same words as on screen', () => {
    const spoken = toolRules.filter(
      (r) =>
        !declarations(r, 'visibility').includes('hidden') &&
        declarations(r, 'content').some((content) => /'[^']+'|"[^"]+"/.test(content) && !/\/\s*(''|"")$/.test(content)),
    );
    expect(spoken.map((r) => `${r.path}: ${r.selector}`)).toEqual([]);
  });
});

describe('the landing page follows the Flat Desk Rule', () => {
  const landingRules = componentStylesheets()
    .filter((s) => s.path.startsWith('src/ui/landing/'))
    .flatMap(cssRules);

  function castsShadow(value: string): boolean {
    return shadowLayers(value).some((layer) => layer !== 'none' && layer !== 'var(--inset)' && !layer.startsWith('inset'));
  }

  const answersTheHand = /:hover|:focus|:active/;
  const buttonRule = (r: CssRule) => /\.btn\b/.test(r.selector);

  it('casts no shadow at rest', () => {
    const resting = landingRules.filter(
      (r) => !answersTheHand.test(r.selector) && declarations(r, 'box-shadow').some(castsShadow),
    );
    expect(resting.map((r) => `${r.path}: ${r.selector}`)).toEqual([]);
  });

  it('rests its primary button on solid Bound Black, so the hover can fade', () => {
    const resting = landingRules.filter((r) => buttonRule(r) && !answersTheHand.test(r.selector));
    const backgrounds = resting.flatMap((r) => [...declarations(r, 'background'), ...declarations(r, 'background-color')]);
    expect(backgrounds).toContain('var(--accent)');
    expect(backgrounds.filter((b) => /gradient/.test(b))).toEqual([]);
  });

  it('keeps its buttons still on hover', () => {
    const lifting = landingRules.filter(
      (r) => /:hover/.test(r.selector) && (buttonRule(r) || /button/.test(r.selector)) &&
        [...declarations(r, 'transform'), ...declarations(r, 'translate')].some((v) => v !== 'none'),
    );
    expect(lifting.map((r) => `${r.path}: ${r.selector}`)).toEqual([]);
  });

  const PAGE_CORNER = '3px';
  const MARK_CORNERS = '4px 9px 9px 4px';
  const onTheScale = /^(0|50%|999px|var\(--radius(-xs|-sm|-lg)?\))$/;

  it('takes its corners from the radius scale, the page corner and the mark', () => {
    const offScale = landingRules.flatMap((r) =>
      declarations(r, 'border-radius')
        .filter((value) => value !== MARK_CORNERS && !value.split(/\s+/).every((c) => c === PAGE_CORNER || onTheScale.test(c)))
        .map((value) => `${r.path}: ${r.selector} { border-radius: ${value} }`),
    );
    expect(offScale).toEqual([]);
  });

  it('draws the nav call to action\'s outline at 3:1 on --bg', () => {
    const nav = componentStylesheets().find((s) => s.path === 'src/ui/landing/Nav.svelte')!;
    const outline = /--outline:\s*color-mix\(in srgb, var\((--[\w-]+)\) (\d+)%, var\((--[\w-]+)\)\)/.exec(nav.css);
    expect(outline, 'Nav.svelte sets --outline as a color-mix of two tokens').not.toBeNull();
    const [, ink, weight, paper] = outline!;
    expect(contrast(mix(colour(ink), colour(paper), Number(weight) / 100), colour('--bg'))).toBeGreaterThanOrEqual(3);
  });
});

describe('placeholders', () => {
  it('are italic and lighter than typed text, so an empty field never looks filled', () => {
    const rule = cssRules(globalStylesheet()).find((r) => r.selector.includes('input::placeholder'));
    expect(rule?.body).toMatch(/color:\s*var\(--placeholder\)/);
    expect(rule?.body).toMatch(/font-style:\s*italic/);
  });
});

describe('landing components keep clear of the tool\'s global classes', () => {
  const SHARED = ['btn', 'sr-only'];
  const landingFolder = join(root, 'src', 'ui', 'landing');
  const components = readdirSync(landingFolder).filter((name) => name.endsWith('.svelte'));

  const styledAlone = new Set(
    cssRules(globalStylesheet()).flatMap((r) =>
      r.selector
        .split(/[\s,>+~]+/)
        .map((compound) => /^\.([\w-]+)(?::.*)?$/.exec(compound)?.[1])
        .filter((name): name is string => name !== undefined),
    ),
  );

  function classesUsed(markup: string): string[] {
    const attributes = [...markup.matchAll(/\bclass="([^"]*)"/g)].flatMap((m) => m[1].replace(/\{[^}]*\}/g, ' ').split(/\s+/));
    const directives = [...markup.matchAll(/\bclass:([\w-]+)/g)].map((m) => m[1]);
    return [...attributes, ...directives].filter(Boolean);
  }

  it.each(components)(`%s takes from app.css only the classes it shares (${SHARED.join(', ')})`, (name) => {
    const markup = readFileSync(join(landingFolder, name), 'utf8');
    expect(classesUsed(markup).filter((c) => styledAlone.has(c) && !SHARED.includes(c))).toEqual([]);
  });
});

describe('dependencies', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });

  it('include Bits UI for headless components', () => {
    expect(Object.keys(pkg.dependencies)).toContain('bits-ui');
  });

  it('include no Tailwind, animation library or webfont package', () => {
    const banned = /tailwind|^motion$|framer-motion|gsap|animejs|^animate|lottie|@fontsource|webfont/;
    expect(names.filter((n) => banned.test(n))).toEqual([]);
  });
});
