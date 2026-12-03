// Public types of the Engine seam. See the spec (issue #1), "Module: Engine".

export type NumberStyle = '1' | '1.' | '1)' | '(1)' | 'roman';
export type WorkingSpaceAmount = 'page' | 'quarter' | 'half' | 'full';
export type WorkingSpaceStyle = 'blank' | 'lined' | 'grid';

/** Rule Set shape, format version 1. */
export interface RuleSet {
  formatVersion: 1;
  name: string;
  description?: string;
  questionLabel: {
    words: string[];
    numberStyle: NumberStyle;
    trailingPunctuation: string[];
    allowLetterSuffix: boolean;
    startOfLineOnly: boolean;
    advancedPattern?: string;
  };
  /** Any of SUB_PART_STYLES: "(a)", "a.", "a)", "(i)", "i.", "1." */
  subPartStyles: string[];
  ignoreZones: { mode: 'auto' } | { mode: 'manual'; top: number; bottom: number };
  endMarker: { mode: 'auto' } | { mode: 'manual'; text: string } | { mode: 'none' };
  splitPolicy: { structured: boolean; mcq: boolean };
  defaults: { workingSpace: WorkingSpaceAmount; keepFrontMatter: boolean };
}

/** Per-Batch settings. */
export interface WorksheetOptions {
  workingSpace: WorkingSpaceAmount;
  workingSpaceStyle: WorkingSpaceStyle;
  keepFrontMatter: boolean;
}

/** A Question number: an integer with an optional letter suffix ("7", "7A"). */
export type QuestionNumber = string;

/** The student's Review decisions, keyed by Question number. */
export interface ReviewOverrides {
  splitFlips?: QuestionNumber[];
  discarded?: QuestionNumber[];
}

export type PlanStatus = 'ok' | 'unreadable' | 'no-questions' | 'invalid';

/**
 * A vertical band of one Source PDF page, in points from the top of the page.
 * The band spans the page's full width.
 */
export interface Region {
  /** 1-based Source PDF page number. */
  page: number;
  top: number;
  bottom: number;
}

/**
 * plain: no Sub-parts (options or not), never split.
 * structured: Sub-parts without option lists.
 * mcq: every Sub-part holds an option list (A–D, (A)–(D), …).
 */
export type QuestionKind = 'plain' | 'structured' | 'mcq';

/** A Sub-part of a Question, at the outermost level of Sub-part markers. */
export interface PlannedSubPart {
  /** The marker as it appears in the Source PDF, e.g. "(a)" or "1.". */
  label: string;
  /** Where the marker's line sits: 1-based page and its top, in points. */
  page: number;
  top: number;
  /**
   * The block this Sub-part becomes when its Question is split, in reading
   * order: the first Sub-part also holds the stem, and the last also holds
   * anything after it up to the end of the Question.
   */
  regions: Region[];
}

/** A Question Margin found, and where its content sits in the Source PDF. */
export interface PlannedQuestion {
  number: QuestionNumber;
  /** The label as it appears in the Source PDF, e.g. "Question 3". */
  labelText: string;
  /** The Question's content in reading order; one Region per Source PDF page it touches. */
  regions: Region[];
  kind: QuestionKind;
  /** Empty for a plain Question. */
  subParts: PlannedSubPart[];
  /**
   * Whether each Sub-part gets its own Working Space: the Split Policy for
   * this kind, flipped when the Question is in `reviewOverrides.splitFlips`.
   * Always false for a plain Question.
   */
  split: boolean;
  /**
   * The student discarded this Question in Review (`reviewOverrides.discarded`):
   * it is not a Question on the Worksheet, and its content runs on from the
   * Question before it, with no Working Space between. With no Question
   * before it, it belongs with Front Matter: kept or left out with it.
   */
  discarded: boolean;
}

export type RejectedReason = 'out-of-sequence' | 'not-at-line-start' | 'in-ignore-zone';

/** Text that looked like a Question Label but was not accepted as one. */
export interface RejectedCandidate {
  number: QuestionNumber;
  labelText: string;
  /** Text of the whole line the match sits in. */
  lineText: string;
  page: number;
  /** Top of the line, in points from the top of the page. */
  top: number;
  reason: RejectedReason;
}

/**
 * A band along the top or bottom edge of a page whose content never belongs
 * to a Question.
 */
export interface IgnoreZone {
  edge: 'top' | 'bottom';
  /** How far the zone reaches in from its edge, in points. */
  depth: number;
  /** 1-based pages the zone applies to. Auto leaves a zone off pages where it would cut other content. */
  pages: number[];
}

export interface IgnoreZones {
  /** Where the zones came from: detected (auto) or the Rule Set's own (manual). */
  mode: 'auto' | 'manual';
  zones: IgnoreZone[];
}

/** The line that ended the last Question. */
export interface EndMarkerMatch {
  /** Text of the whole line. */
  text: string;
  page: number;
  /** Top of the line, in points from the top of the page. */
  top: number;
}

/** Everything before the first Question. */
export interface FrontMatter {
  /** 1-based pages that lie wholly before the first Question; copied unchanged. */
  pages: number[];
  /** Content above the first Question on its own page, if any. */
  regions: Region[];
}

/**
 * Something about a Source PDF that may make its Worksheet wrong. The
 * Worksheet is still built.
 */
export interface PlanWarning {
  kind: 'two-column';
  /** 1-based Source PDF pages the warning is about. */
  pages: number[];
  /** What to tell the student. */
  message: string;
}

/** What laying out a Worksheet needs from the Source PDF, kept so Review can rebuild without reading it again. */
export interface PlanLayout {
  /** Worksheet page size in points: the size of the Source PDF's first page. */
  pageSize: [number, number];
  /**
   * Vertical extents of what is printed on each Source PDF page (index =
   * page - 1), so a Region too tall for a page is split between lines.
   */
  printed: { top: number; bottom: number }[][];
}

/**
 * Plain, serialisable description of what Margin found and decided.
 */
export interface Plan {
  status: PlanStatus;
  /** Human-readable reason when status is not "ok". */
  message?: string;
  pageCount: number;
  ignoreZones: IgnoreZones;
  /** Null when the first Question starts at the top of the document. */
  frontMatter: FrontMatter | null;
  endMarker: EndMarkerMatch | null;
  /** Accepted Questions, in order. */
  questions: PlannedQuestion[];
  rejectedCandidates: RejectedCandidate[];
  warnings: PlanWarning[];
  /** Set when status is "ok". */
  layout?: PlanLayout;
}

export interface BuildResult {
  plan: Plan;
  /** The Worksheet, or null when no Worksheet could be built. */
  worksheetPdf: Uint8Array | null;
}
