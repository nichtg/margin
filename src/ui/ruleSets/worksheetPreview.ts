import type { Plan, RuleSet, WorksheetOptions } from '../../engine';
import { layOutWorksheet, worksheetContent, type WorksheetPageLayout } from '../../engine/worksheetLayout';
import { plural } from '../../workspace/words';
import { readout } from './preview';

export type WorksheetPreviewPage = WorksheetPageLayout;

export type PreviewView = 'found' | 'worksheet';

export interface PreviewShowing {
  ruleSet: RuleSet;
  found: unknown;
  worksheet: WorksheetPreviewPage[];
}

export interface SwitchNote {
  text: string;
  action: string;
  view: PreviewView;
}

export function worksheetPreview(plan: Plan, options: Pick<WorksheetOptions, 'workingSpace' | 'keepFrontMatter'>, sourceWidths: number[]): WorksheetPreviewPage[] {
  if (plan.status !== 'ok' || !plan.layout || plan.questions.length === 0) return [];
  const { pageSize, printed } = plan.layout;
  return layOutWorksheet(worksheetContent(plan, options.keepFrontMatter), { workingSpace: options.workingSpace, pageSize, marks: printed, sourceWidths });
}

export function workingSpaceCount(pages: WorksheetPreviewPage[]): string {
  return plural(
    pages.reduce((n, p) => n + p.workingSpaces.length, 0),
    'working space',
    'working spaces',
  );
}

export interface PreviewSummary {
  head: string;
  detail: string;
}

export interface PreviewSummaryInput {
  name: string | null;
  broken: boolean;
  plan: Plan | null;
  pages: WorksheetPreviewPage[];
  fixable: boolean;
}

export function previewSummary({ name, broken, plan, pages, fixable }: PreviewSummaryInput): PreviewSummary {
  if (name === null) return { head: 'No paper to preview', detail: 'Choose a PDF to see what this finds' };
  if (broken) return { head: 'Fix the rule set to update the preview', detail: '' };
  if (!plan) return { head: 'Reading the paper…', detail: '' };
  if (!pages.length) return { head: `No questions found in ${name}`, detail: fixable ? 'See the preview for what Margin saw' : 'Check the question labels' };
  return { head: readout(plan), detail: `Worksheet: ${plural(pages.length, 'page', 'pages')} · ${workingSpaceCount(pages)}` };
}

export function workingSpaceKeys(pages: WorksheetPreviewPage[]): string[][] {
  const seen = new Map<string, number>();
  return pages.map((p) =>
    p.workingSpaces.map(({ label }) => {
      const n = seen.get(label) ?? 0;
      seen.set(label, n + 1);
      return n ? `${label}#${n}` : label;
    }),
  );
}

function placesByKey(pages: WorksheetPreviewPage[]): Map<string, string> {
  const keys = workingSpaceKeys(pages);
  return new Map(pages.flatMap((p, i) => p.workingSpaces.map((w, j) => [keys[i][j], `${i}:${w.top}:${w.bottom}`] as const)));
}

export function changedWorkingSpaces(before: WorksheetPreviewPage[], after: WorksheetPreviewPage[]): Set<string> {
  const was = placesByKey(before);
  return new Set([...placesByKey(after)].filter(([key, place]) => was.get(key) !== place).map(([key]) => key));
}

const WORKSHEET_SETTINGS: { name: string; changed: (a: RuleSet, b: RuleSet) => boolean }[] = [
  { name: 'Space under each question or sub-part', changed: (a, b) => a.defaults.workingSpace !== b.defaults.workingSpace },
  { name: 'Keep the cover page', changed: (a, b) => a.defaults.keepFrontMatter !== b.defaults.keepFrontMatter },
];

const NOTES: Record<PreviewView, (change: string) => SwitchNote> = {
  worksheet: (change) => ({ text: `${change} the worksheet, not what Margin finds.`, action: 'Show the worksheet', view: 'worksheet' }),
  found: (change) => ({ text: `${change} what Margin finds, not the worksheet.`, action: 'Show questions found', view: 'found' }),
};

const changedViews = (before: PreviewShowing, after: PreviewShowing): Record<PreviewView, boolean> => ({
  found: JSON.stringify(before.found) !== JSON.stringify(after.found),
  worksheet: JSON.stringify(before.worksheet) !== JSON.stringify(after.worksheet),
});

export function affectedView(before: PreviewShowing, after: PreviewShowing): PreviewView | null {
  const changed = changedViews(before, after);
  return changed.found ? 'found' : changed.worksheet ? 'worksheet' : null;
}

export function switchNote(shown: PreviewView, before: PreviewShowing, after: PreviewShowing): SwitchNote | null {
  const changed = changedViews(before, after);
  const hidden: PreviewView = shown === 'found' ? 'worksheet' : 'found';
  if (changed[shown] || !changed[hidden]) return null;
  const setting = WORKSHEET_SETTINGS.find((s) => s.changed(before.ruleSet, after.ruleSet));
  return NOTES[hidden](setting ? `${setting.name} changes` : 'That change affects');
}
