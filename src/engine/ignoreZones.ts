import type { Mark } from './pageContent';
import type { IgnoreZone, IgnoreZones, RuleSet } from './types';

// Auto detection only looks this far (as a fraction of page height) from the top and bottom edges.
const EDGE_SEARCH_FRACTION = 0.15;
// How far apart (points) the same header or footer may sit on different pages.
const SAME_PLACE_TOLERANCE = 4;
// Extra room (points) a zone leaves around the repeated content it covers.
const ZONE_PAD = 2;

type Edge = IgnoreZone['edge'];

// Finds headers and footers repeated near the top or bottom of most pages; `excluded` marks never count.
export function findIgnoreZones(
  setting: RuleSet['ignoreZones'],
  marks: Mark[][],
  heights: number[],
  excluded: (mark: Mark) => boolean,
): IgnoreZones {
  if (setting.mode === 'manual') {
    // Bands are fractions of each page's own height: one zone per page height.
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
  // Distance of a mark's near and far sides from the zone's edge.
  const near = (m: Mark) => (edge === 'top' ? m.top : heights[m.page - 1] - m.bottom);
  const far = (m: Mark) => (edge === 'top' ? m.bottom : heights[m.page - 1] - m.top);

  const inBand = marks.map((page, i) => page.filter((m) => far(m) <= EDGE_SEARCH_FRACTION * heights[i] && !excluded(m)));
  // More than half the pages, and at least two.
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
  // Leaves the zone off any page where it would cut content that isn't repeated.
  const pages = marks.flatMap((page, i) => (page.some((m) => !repeated.has(m) && near(m) < depth) ? [] : [i + 1]));
  return pages.length ? { edge, depth, pages } : null;
}

// Lowercases, replaces each run of digits with "#" so page numbers match, and collapses spaces.
const normalise = (text: string) => text.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();

function samePlace(a: Mark, b: Mark, near: (m: Mark) => number, far: (m: Mark) => number): boolean {
  const close = (x: number, y: number) => Math.abs(x - y) <= SAME_PLACE_TOLERANCE;
  if (a.line && b.line) return normalise(a.line.text) === normalise(b.line.text) && close(far(a), far(b));
  if (a.graphic && b.graphic) {
    return a.graphic === b.graphic && close(near(a), near(b)) && close(far(a), far(b)) && close(a.left, b.left) && close(a.right, b.right);
  }
  return false;
}

// The part of a page that Ignore Zones leave for content, in points from the top.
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
