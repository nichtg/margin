import { buildWorksheet, type Region, type RuleSet } from '../src/engine';
import { makeSourcePdf, type FixtureLine } from '../tests/fixtures/sourcePdf';
import { readVisibleText } from '../tests/support/visibleText';
import { questionNRuleSet } from '../tests/support/ruleSets';
import type { LandingPaper, PaperBlock } from '../src/ui/landing/paper';

// Builds the landing page's synthetic paper, runs Margin on it, and records where each piece sits
// on the paper and on the worksheet. `npm run landing:paper` writes the result to src/ui/landing/paper.json.

const SIZE = 11;
const line = (text: string, y: number, x = 96, bold = false): FixtureLine => ({
  text,
  x,
  y,
  size: SIZE,
  font: bold ? 'Times-Bold' : 'Times-Roman',
});
const label = (text: string, y: number) => line(text, y, 56, true);
const part = (marker: string, text: string, y: number) => [line(marker, y, 72), line(text, y)];

const lines: FixtureLine[] = [
  { text: 'Tutorial 3', x: 56, y: 64, size: 16, font: 'Times-Bold' },
  { text: 'Limits and derivatives', x: 56, y: 84, size: SIZE, font: 'Times-Italic' },
  label('Question 1', 124),
  line('Let f(x) = x² - 3x + 2. Answer each part, showing', 142, 56),
  line('your working.', 158, 56),
  ...part('(a)', "Find f'(x) from first principles.", 180),
  ...part('(b)', 'Find the gradient of the curve where it crosses the', 200),
  line('x-axis, and the equation of the', 216),
  line('tangent there.', 232),
  label('Question 2', 270),
  line('Evaluate the limit of sin(3x) / x as x tends to 0,', 288, 56),
  line('giving a reason for each step.', 304, 56),
  label('Question 3', 342),
  line('A ladder 5 m long leans against a wall. Its foot slides', 360, 56),
  line('away from the wall at 0.5 m/s.', 376, 56),
  ...part('(a)', 'At what speed does the top slide down when the foot', 398),
  line('is 3 m from the wall?', 414),
  ...part('(b)', 'At what rate is the angle with the ground changing?', 436),
  label('Question 4', 474),
  line('Sketch y = x e^(-x), marking any stationary points and', 492, 56),
  line('points of inflection.', 508, 56),
];

const ruleSet: RuleSet = { ...questionNRuleSet, splitPolicy: { structured: true, mcq: false } };
const options = { workingSpace: 'quarter', workingSpaceStyle: 'blank', keepFrontMatter: true } as const;

// Roughly where a line's glyphs start above its baseline.
const ASCENT = 0.8;

export async function makeLandingPaper(): Promise<LandingPaper> {
  const source = await makeSourcePdf({ pages: [{ lines }] });
  const { plan, worksheetPdf } = await buildWorksheet(source, { ruleSet, options, edits: {} });
  if (plan.status !== 'ok' || !worksheetPdf || !plan.layout) throw new Error(`Margin could not build the paper: ${plan.message}`);
  const worksheet = await readVisibleText(worksheetPdf);

  const pieces: { label: string | null; region: Region; workingSpace: boolean }[] = [
    ...(plan.frontMatter?.regions ?? []).map((region) => ({ label: null, region, workingSpace: false })),
    ...plan.questions.flatMap((q) =>
      q.subParts.some((s) => s.split)
        ? q.subParts.map((s) => ({ label: `${q.labelText} ${s.label}`, region: one(s.regions), workingSpace: true }))
        : [{ label: q.labelText, region: one(q.regions), workingSpace: true }],
    ),
  ];

  const placed = pieces.map(({ label, region }) => {
    const own = lines.filter((l) => l.y - (l.size ?? SIZE) * ASCENT >= region.top - 1 && l.y <= region.bottom + 1);
    // The block's longest line is unique on the paper, so it finds the block on the worksheet.
    const longest = own.reduce((a, b) => (b.text.length > a.text.length ? b : a));
    const page = worksheet.find((p) => p.items.some((i) => i.text === longest.text));
    const item = page?.items.find((i) => i.text === longest.text);
    if (!page || !item) throw new Error(`"${longest.text}" is not on the worksheet`);
    const shift = item.y - longest.y;
    return {
      label,
      source: { top: region.top, bottom: region.bottom },
      worksheet: { page: page.pageNumber, top: round(region.top + shift) },
      bottom: region.bottom + shift,
      lines: own.map((l) => ({
        text: l.text,
        x: l.x,
        top: round(l.y - (l.size ?? SIZE) * ASCENT - region.top),
        size: l.size ?? SIZE,
        bold: l.font === 'Times-Bold',
      })),
    };
  });

  // Working space fills the gap down to the next block on the same worksheet page.
  const gaps = placed.map((b, i) => {
    const next = placed[i + 1];
    return next && next.worksheet.page === b.worksheet.page ? next.worksheet.top - b.bottom : null;
  });
  const fullGap = Math.max(...pieces.map((p, i) => (p.workingSpace ? (gaps[i] ?? 0) : 0)));

  const blocks: PaperBlock[] = placed.map(({ bottom: _bottom, ...b }, i) => ({
    ...b,
    workingSpace: pieces[i].workingSpace ? round(gaps[i] ?? fullGap) : 0,
  }));
  return { pageSize: plan.layout.pageSize, blocks };
}

function one(regions: Region[]): Region {
  if (regions.length !== 1) throw new Error('Each block of the landing paper must sit on one page');
  return regions[0];
}

const round = (n: number) => Math.round(n * 100) / 100;
