import type { BatchSource } from '../batch';
import type { BuildRequest, Plan, RuleSet } from '../engine';
import { optionsFrom } from '../ruleSets/starters';
import type { BuildWorksheet, Row } from './workspace';

export interface PreviewPaper {
  id: number | null;
  name: string;
  source: BatchSource;
}

export interface PaperGroup {
  course: string;
  papers: PreviewPaper[];
}

export const PREVIEW_ONLY = 'preview-only';

export const paperKey = (paper: Pick<PreviewPaper, 'id'>) => (paper.id === null ? PREVIEW_ONLY : String(paper.id));

const MAX_UNGROUPED_PAPERS = 8;
const OTHER_PAPERS = 'Other papers';
const COURSE_CODE = /^[A-Z]{2,4}\d{4}[A-Z]?(?![A-Z0-9])/i;

export function previewPapers(rows: readonly Pick<Row, 'id' | 'name' | 'source' | 'failure' | 'item'>[]): PreviewPaper[] {
  const readable = (r: Pick<Row, 'failure' | 'item'>) => (r.failure === null && r.item?.plan?.status !== 'unreadable') || r.failure === 'no-questions';
  return rows.filter(readable).map((r) => ({ id: r.id, name: r.name, source: r.source }));
}

export function withPreviewOnly(papers: readonly PreviewPaper[], previewOnly: BatchSource | null): PreviewPaper[] {
  return previewOnly ? [...papers, { id: null, name: previewOnly.name, source: previewOnly }] : [...papers];
}

export function startPaper(papers: readonly PreviewPaper[], selectedId: number | null): PreviewPaper | null {
  return papers.find((p) => p.id === selectedId) ?? papers[0] ?? null;
}

export function paperGroups(papers: readonly PreviewPaper[]): PaperGroup[] | null {
  if (papers.length <= MAX_UNGROUPED_PAPERS) return null;
  const byCourse = new Map<string, PreviewPaper[]>();
  for (const paper of papers) {
    const course = COURSE_CODE.exec(paper.name)?.[0].toUpperCase() ?? OTHER_PAPERS;
    byCourse.set(course, [...(byCourse.get(course) ?? []), paper]);
  }
  const rank = (course: string) => (course === OTHER_PAPERS ? 1 : 0);
  return [...byCourse]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([course, list]) => ({ course, papers: list }));
}

export const previewRequest = (ruleSet: RuleSet): BuildRequest => ({ ruleSet, options: optionsFrom(ruleSet), edits: {} });

export const foundQuestions = (plan: Plan) => (plan.status === 'ok' ? plan.questions : []);

export async function papersFindingNothing<Paper extends Pick<PreviewPaper, 'source'>>(papers: readonly Paper[], ruleSet: RuleSet, build: BuildWorksheet): Promise<Paper[]> {
  const request = previewRequest(ruleSet);
  const findsNothing = async ({ source }: Paper) => {
    try {
      return foundQuestions((await build(new Uint8Array(await source.arrayBuffer()), request)).plan).length === 0;
    } catch {
      return true;
    }
  };
  const failing: Paper[] = [];
  for (const paper of papers) if (await findsNothing(paper)) failing.push(paper);
  return failing;
}
