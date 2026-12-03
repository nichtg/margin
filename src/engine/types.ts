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
  /** e.g. "(a)", "a.", "a)", "(i)", "i.", "1." */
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

/** A Question Margin found, and where its content sits in the Source PDF. */
export interface PlannedQuestion {
  number: QuestionNumber;
  /** The label as it appears in the Source PDF, e.g. "Question 3". */
  labelText: string;
  /** The Question's content in reading order; one Region per Source PDF page it touches. */
  regions: Region[];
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

/**
 * Plain, serialisable description of what Margin found and decided.
 * Later tickets extend this (Sub-parts).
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
}

export interface BuildResult {
  plan: Plan;
  /** The Worksheet, or null when no Worksheet could be built. */
  worksheetPdf: Uint8Array | null;
}
