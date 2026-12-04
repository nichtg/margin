import type { Plan, RuleSet } from '../../engine';
import { MIN_CONTENT_FRACTION } from '../../ruleSets/validate';

type ManualZones = Extract<RuleSet['ignoreZones'], { mode: 'manual' }>;

// Something drawn over a preview page. `top` and `bottom` are fractions of the page height.
export interface PreviewBox {
  kind: 'ignore' | 'question' | 'part' | 'end';
  top: number;
  bottom: number;
  label?: string;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

// Boxes to draw over each sample Source PDF page, as fractions of the page height.
export function previewOverlays(plan: Plan, heights: number[]): PreviewBox[][] {
  const pages: PreviewBox[][] = heights.map(() => []);
  const at = (page: number) => pages[page - 1];
  const frac = (page: number, points: number) => round(points / heights[page - 1]);

  for (const zone of plan.ignoreZones.zones) {
    for (const page of zone.pages) {
      if (!at(page)) continue;
      const depth = frac(page, zone.depth);
      at(page).push(zone.edge === 'top' ? { kind: 'ignore', top: 0, bottom: depth } : { kind: 'ignore', top: round(1 - depth), bottom: 1 });
    }
  }
  for (const q of plan.questions) {
    q.regions.forEach((r, i) => {
      const label = i === 0 ? q.labelText : `${q.labelText} (cont.)`;
      at(r.page)?.push({ kind: 'question', top: frac(r.page, r.top), bottom: frac(r.page, r.bottom), label });
    });
    if (!q.subParts.some((s) => s.split)) continue;
    for (const s of q.subParts) {
      for (const r of s.regions) at(r.page)?.push({ kind: 'part', top: frac(r.page, r.top), bottom: frac(r.page, r.bottom), label: s.label });
    }
  }
  const end = plan.endMarker;
  if (end && at(end.page)) {
    const top = frac(end.page, end.top);
    at(end.page).push({ kind: 'end', top, bottom: top, label: `End marker: ${end.text}` });
  }
  return pages;
}

const counted = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

// One line saying what the rules find on a paper, such as "Finds 5 questions · 7 sub-parts".
export function readout(plan: Plan): string {
  const questions = plan.status === 'ok' ? plan.questions : [];
  if (questions.length === 0) return 'Finds no questions';
  const parts = questions.reduce((n, q) => n + q.subParts.length, 0);
  return `Finds ${counted(questions.length, 'question')}${parts ? ` · ${counted(parts, 'sub-part')}` : ''}`;
}

// Manual bands to start from when the student takes over: where Auto put its
// zones on the sample, or no bands without one.
export function manualFromAuto(plan: Plan | null, heights: number[]): ManualZones {
  const deepest = (edge: 'top' | 'bottom') =>
    Math.max(
      0,
      ...(plan?.ignoreZones.zones ?? [])
        .filter((z) => z.edge === edge)
        .flatMap((z) => z.pages.filter((p) => heights[p - 1]).map((p) => round(z.depth / heights[p - 1]))),
    );
  return { mode: 'manual', top: deepest('top'), bottom: deepest('bottom') };
}

// Move one band's inner edge to the pointer, at `y` (fraction of page height
// from the top), keeping room for Questions between the bands.
export function dragBand(zones: ManualZones, edge: 'top' | 'bottom', y: number): ManualZones {
  const room = 1 - MIN_CONTENT_FRACTION;
  const clamp = (n: number, max: number) => round(Math.min(Math.max(n, 0), max));
  return edge === 'top'
    ? { ...zones, top: clamp(y, room - zones.bottom) }
    : { ...zones, bottom: clamp(1 - y, room - zones.top) };
}
