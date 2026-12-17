import type { BatchSource } from '../../batch';
import type { LabelFix, NearMiss, Plan, RuleSet } from '../../engine';
import { allowedSymbols, withLabelFix } from '../../engine/questionLabels';
import { workingSpacePieces } from '../../engine/workingSpacePieces';
import { MIN_CONTENT_FRACTION } from '../../ruleSets/validate';
import type { BuildWorksheet } from '../../workspace';
import { plural } from '../../workspace/words';
import { optionsFrom } from '../../ruleSets/starters';

type ManualZones = Extract<RuleSet['ignoreZones'], { mode: 'manual' }>;

export interface PreviewBox {
  kind: 'ignore' | 'question' | 'part' | 'end';
  top: number;
  bottom: number;
  label?: string;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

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
      const label = i === 0 ? `${q.labelText} · ${plural(workingSpacePieces(q).length, 'working space', 'working spaces')}` : `${q.labelText} (cont.)`;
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

const NO_QUESTIONS = 'No questions found';

const foundQuestions = (plan: Plan) => (plan.status === 'ok' ? plan.questions : []);

export function readout(plan: Plan): string {
  const questions = foundQuestions(plan);
  if (questions.length === 0) return NO_QUESTIONS;
  const parts = questions.reduce((n, q) => n + q.subParts.length, 0);
  return `Finds ${plural(questions.length, 'question', 'questions')}${parts ? ` · ${plural(parts, 'sub-part', 'sub-parts')}` : ''}`;
}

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

export function dragBand(zones: ManualZones, edge: 'top' | 'bottom', y: number): ManualZones {
  const room = 1 - MIN_CONTENT_FRACTION;
  const clamp = (n: number, max: number) => round(Math.min(Math.max(n, 0), max));
  return edge === 'top'
    ? { ...zones, top: clamp(y, room - zones.bottom) }
    : { ...zones, bottom: clamp(1 - y, room - zones.top) };
}

export interface NearMissGroup {
  fix: LabelFix;
  form: string;
  nearMisses: NearMiss[];
  sentence: string;
  button: string;
}

export interface AddedFix {
  form: string;
  page: number;
  undo: boolean;
}

export type NearMissLine = { kind: 'miss'; group: number } | { kind: 'added'; sentence: string; undo: boolean };

export type NearMissReport =
  | { kind: 'none' }
  | { kind: 'fixable'; headline: string | null; groups: NearMissGroup[]; lines: NearMissLine[] }
  | { kind: 'nothing-fixable' }
  | { kind: 'pattern'; sentence: string | null; nearMiss: NearMiss | null };

const quoted = (text: string) => `“${text}”`;

const pagesText = (pages: number[]) =>
  pages.length === 1 ? `page ${pages[0]}` : `pages ${pages.slice(0, -1).join(', ')} and ${pages[pages.length - 1]}`;

const labelForm = ({ word, symbol }: NearMiss) => `${word} N${symbol}`;

const fixKey = (fix: LabelFix) => JSON.stringify([fix.word ?? null, fix.symbol ?? null]);

function groupByFix(nearMisses: NearMiss[]): NearMissGroup[] {
  const groups = new Map<string, NearMiss[]>();
  for (const nearMiss of nearMisses) {
    if (!nearMiss.fix) continue;
    const key = fixKey(nearMiss.fix);
    groups.set(key, [...(groups.get(key) ?? []), nearMiss]);
  }
  return [...groups.values()].map((members) => {
    const [first] = members;
    const more = members.length > 1 ? ` and ${members.length - 1} more like it` : '';
    const pages = [...new Set(members.map((m) => m.page))];
    const form = labelForm(first);
    return { fix: first.fix!, form, nearMisses: members, sentence: `Margin saw ${quoted(first.labelText)}${more} on ${pagesText(pages)}.`, button: `Add ${quoted(form)} as a label` };
  });
}

const fixApplied = (label: RuleSet['questionLabel'], { word, symbol }: LabelFix) =>
  (word === undefined || label.words.includes(word)) && (symbol === undefined || allowedSymbols(label).includes(symbol));

export function applyNearMissFix(ruleSet: RuleSet, { fix }: Pick<NearMissGroup, 'fix'>): RuleSet {
  return { ...ruleSet, questionLabel: withLabelFix(ruleSet.questionLabel, fix) };
}

function linesInPageOrder(groups: NearMissGroup[], added: AddedFix[]): NearMissLine[] {
  const lines = [
    ...added.map((a) => ({ page: a.page, line: { kind: 'added', sentence: `Added ${quoted(a.form)} as a label.`, undo: a.undo } as const })),
    ...groups.map((g, group) => ({ page: g.nearMisses[0].page, line: { kind: 'miss', group } as const })),
  ];
  return lines.sort((a, b) => a.page - b.page).map(({ line }) => line);
}

function headline(found: number, groups: NearMissGroup[], added: AddedFix[]): string | null {
  if (!groups.length || added.some((a) => a.undo)) return null;
  return found ? `Finds ${plural(found, 'question', 'questions')}.` : `${NO_QUESTIONS}.`;
}

export function nearMissReport(plan: Plan, ruleSet: RuleSet, added: AddedFix[] = []): NearMissReport {
  const found = foundQuestions(plan).length;
  if (ruleSet.questionLabel.advancedPattern?.trim()) {
    if (found) return { kind: 'none' };
    const [nearMiss = null] = plan.nearMisses;
    const sentence = nearMiss && `Margin saw ${quoted(nearMiss.labelText)} on page ${nearMiss.page}, but your pattern doesn’t match it.`;
    return { kind: 'pattern', sentence, nearMiss };
  }
  const groups = groupByFix(plan.nearMisses).filter((g) => !fixApplied(ruleSet.questionLabel, g.fix));
  if (groups.length || added.length) return { kind: 'fixable', headline: headline(found, groups, added), groups, lines: linesInPageOrder(groups, added) };
  return found ? { kind: 'none' } : { kind: 'nothing-fixable' };
}

export interface BatchFinding {
  finding: number;
  total: number;
}

export function fixResult(found: number, batch: BatchFinding | null): string {
  const inBatch = batch ? ` · ${batch.finding} of ${plural(batch.total, 'paper', 'papers')} in your batch` : '';
  return `Now finds ${plural(found, 'question', 'questions')}${inBatch}`;
}

export async function batchFinding(papers: readonly { source: BatchSource }[], ruleSet: RuleSet, build: BuildWorksheet): Promise<BatchFinding> {
  const request = { ruleSet, options: optionsFrom(ruleSet), edits: {} };
  const finds = async ({ source }: { source: BatchSource }) => {
    try {
      return foundQuestions((await build(new Uint8Array(await source.arrayBuffer()), request)).plan).length > 0;
    } catch {
      return false;
    }
  };
  let finding = 0;
  for (const paper of papers) if (await finds(paper)) finding++;
  return { finding, total: papers.length };
}

export type LabelField = 'label-words' | 'advanced-pattern';

export interface NearMissBox {
  group: number;
  top: number;
  bottom: number;
  left: number;
  right: number;
}

const listedNearMisses = (report: NearMissReport): NearMiss[][] => {
  if (report.kind === 'fixable') return report.groups.map((g) => g.nearMisses);
  if (report.kind === 'pattern' && report.nearMiss) return [[report.nearMiss]];
  return [];
};

export function nearMissBoxes(report: NearMissReport, sizes: { width: number; height: number }[]): NearMissBox[][] {
  const pages: NearMissBox[][] = sizes.map(() => []);
  listedNearMisses(report).forEach((members, group) => {
    for (const m of members) {
      const size = sizes[m.page - 1];
      if (!size) continue;
      pages[m.page - 1].push({ group, top: round(m.top / size.height), bottom: round(m.bottom / size.height), left: round(m.left / size.width), right: round(m.right / size.width) });
    }
  });
  for (const page of pages) page.sort((a, b) => a.top - b.top);
  return pages;
}
