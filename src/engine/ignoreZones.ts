import type { Mark } from './pageContent';
import type { IgnoreZone, IgnoreZones, RuleSet } from './types';

const EDGE_SEARCH_FRACTION = 0.15;
const SAME_PLACE_TOLERANCE = 4;
const ZONE_PAD = 2;

type Edge = IgnoreZone['edge'];

export function findIgnoreZones(
  setting: RuleSet['ignoreZones'],
  marks: Mark[][],
  heights: number[],
  excluded: (mark: Mark) => boolean,
): IgnoreZones {
  if (setting.mode === 'manual') {
    const byHeight = new Map<number, number[]>();
    heights.forEach((h, i) => byHeight.set(h, [...(byHeight.get(h) ?? []), i + 1]));
    const zones: IgnoreZone[] = [];
    for (const edge of ['top', 'bottom'] as const) {
      if (setting[edge] <= 0) continue;
      for (const [height, pages] of byHeight) zones.push({ edge, depth: setting[edge] * height, pages });
    }
    return { mode: 'manual', zones };
  }

  const zones: IgnoreZone[] = [];
  if (heights.length >= 2) {
    for (const edge of ['top', 'bottom'] as const) {
      const zone = autoZone(edge, marks, heights, excluded);
      if (zone) zones.push(zone);
    }
  }
  return { mode: 'auto', zones };
}

function autoZone(edge: Edge, marks: Mark[][], heights: number[], excluded: (m: Mark) => boolean): IgnoreZone | null {
  const near = (m: Mark) => (edge === 'top' ? m.top : heights[m.page - 1] - m.bottom);
  const far = (m: Mark) => (edge === 'top' ? m.bottom : heights[m.page - 1] - m.top);

  const inBand = marks.map((page, i) => page.filter((m) => far(m) <= EDGE_SEARCH_FRACTION * heights[i] && !excluded(m)));
  const mostPages = Math.max(2, Math.floor(heights.length / 2) + 1);

  const repeated = new Set<Mark>();
  for (const page of inBand) {
    for (const mark of page) {
      const pagesWithIt = inBand.filter((other) => other.some((o) => samePlace(mark, o, near, far))).length;
      if (pagesWithIt >= mostPages) repeated.add(mark);
    }
  }
  if (repeated.size === 0) return null;

  const depth = Math.max(...[...repeated].map(far)) + ZONE_PAD;
  const pages = marks.flatMap((page, i) => (page.some((m) => !repeated.has(m) && near(m) < depth) ? [] : [i + 1]));
  return pages.length ? { edge, depth, pages } : null;
}

const normalise = (text: string) => text.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();

function samePlace(a: Mark, b: Mark, near: (m: Mark) => number, far: (m: Mark) => number): boolean {
  const close = (x: number, y: number) => Math.abs(x - y) <= SAME_PLACE_TOLERANCE;
  if (a.line && b.line) return normalise(a.line.text) === normalise(b.line.text) && close(far(a), far(b));
  if (a.graphic && b.graphic) {
    return a.graphic === b.graphic && close(near(a), near(b)) && close(far(a), far(b)) && close(a.left, b.left) && close(a.right, b.right);
  }
  return false;
}

export function contentBand(zones: IgnoreZones, page: number, height: number): { top: number; bottom: number } {
  let top = 0;
  let bottom = height;
  for (const zone of zones.zones) {
    if (!zone.pages.includes(page)) continue;
    if (zone.edge === 'top') top = Math.max(top, zone.depth);
    else bottom = Math.min(bottom, height - zone.depth);
  }
  return { top, bottom };
}
