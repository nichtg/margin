import type { BatchSource } from '../../batch';
import type { Row } from '../../workspace';

// A paper the rule set preview can show: one from the batch, or one chosen just for the preview.
export interface PreviewPaper {
  // The batch row's id; null for a paper chosen only for the preview.
  id: number | null;
  name: string;
  source: BatchSource;
}

export interface PaperGroup {
  course: string;
  papers: PreviewPaper[];
}

// A batch longer than this gets its picker grouped by course.
const MAX_UNGROUPED_PAPERS = 8;
const OTHER_PAPERS = 'Other papers';
// A course code at the start of a file name: "CS2040", "MA1521", "CS2040S".
const COURSE_CODE = /^[A-Z]{2,4}\d{4}[A-Z]?(?![A-Z0-9])/i;

// Batch papers Margin can read: ready ones, ones still working, and ones where it found no questions.
// A scan has no text, even once its questions are marked by hand.
export function previewPapers(rows: readonly Pick<Row, 'id' | 'name' | 'source' | 'failure' | 'item'>[]): PreviewPaper[] {
  const readable = (r: Pick<Row, 'failure' | 'item'>) => (r.failure === null && r.item?.plan?.status !== 'unreadable') || r.failure === 'no-questions';
  return rows.filter(readable).map((r) => ({ id: r.id, name: r.name, source: r.source }));
}

// The selected paper if the preview can show it, else the first one it can.
export function startPaper(papers: readonly PreviewPaper[], selectedId: number | null): PreviewPaper | null {
  return papers.find((p) => p.id === selectedId) ?? papers[0] ?? null;
}

// The picker's groups by course code, or null for a short batch that is listed as it is.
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
