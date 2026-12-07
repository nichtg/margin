// Public types of the Engine seam, shared with the worker and UI.

import type { InvalidReason } from './fileMessages';

export type { InvalidReason };

export type NumberStyle = '1' | '1.' | '1)' | '(1)' | 'roman';
export type WorkingSpaceAmount = 'page' | 'quarter' | 'half' | 'full';
export type WorkingSpaceStyle = 'blank' | 'lined' | 'grid';

// Rule Set shape, format version 1.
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
  // Any of SUB_PART_STYLES: "(a)", "a.", "a)", "(i)", "i.", "1."
  subPartStyles: string[];
  ignoreZones: { mode: 'auto' } | { mode: 'manual'; top: number; bottom: number };
  endMarker: { mode: 'auto' } | { mode: 'manual'; text: string } | { mode: 'none' };
  splitPolicy: { structured: boolean; mcq: boolean };
  defaults: { workingSpace: WorkingSpaceAmount; keepFrontMatter: boolean };
}

// Per-Batch settings.
export interface WorksheetOptions {
  workingSpace: WorkingSpaceAmount;
  workingSpaceStyle: WorkingSpaceStyle;
  keepFrontMatter: boolean;
}

// A Question number: an integer with an optional letter suffix ("7", "7A").
export type QuestionNumber = string;

// Names one Question for as long as its Plan lasts, whatever its number or place.
// Detection numbers its Questions "d1", "d2"… in order; an edit that adds a Question brings its own id.
export type QuestionId = string;

// A point in the Source PDF: a 1-based page and a distance from its top, in points.
export interface PagePosition {
  page: number;
  top: number;
}

// What the student changed about one Question in the editor; a field left out keeps what Margin found.
export interface QuestionEdit {
  // Whether Working Space goes at each boundary between Sub-parts, in place of the Split Policy's choice.
  // Keyed by the index of the Sub-part after the boundary (1 is between the first and second); a boundary left out keeps it.
  subPartSplits?: Record<number, boolean>;
  // Not a Question after all: its content joins the Question before it, or the Front Matter.
  discarded?: boolean;
  // Where the Question starts or ends instead; either may be on another page.
  start?: PagePosition;
  end?: PagePosition;
}

// A Question the student added in the editor, holding the content from `start` up to `end`.
// An added Question's number and label text.
export interface QuestionName {
  number: QuestionNumber;
  labelText: string;
}

export interface AddedQuestion {
  // Chosen by the caller, never of the form detection uses ("d1", "d2"…).
  id: QuestionId;
  // Left out only on a Question marked by hand that the student hasn't named: it is numbered in page order.
  name?: QuestionName;
  start: PagePosition;
  end: PagePosition;
  // The Question it was cut from, if any: it takes that Question's kind and Sub-parts in its range.
  from?: QuestionId;
  // Marked by the student on a paper where Margin found no Questions, so it can be renamed.
  byHand?: boolean;
  // Where each Sub-part after the first starts, marked by hand; the first starts with the Question.
  parts?: PagePosition[];
}

// The student's changes in the editor, made against the Plan, never against the Source PDF.
// Every build applies them afresh to the detected Questions, so dropping an edit undoes it.
export interface EditorEdits {
  questions?: Record<QuestionId, QuestionEdit>;
  // Questions the student added, such as the second half of a split, in the order they were added.
  added?: AddedQuestion[];
}

export type PlanStatus = 'ok' | 'unreadable' | 'no-questions' | 'invalid';

// A full-width band of one Source PDF page, in points from the top of the page.
export interface Region {
  // 1-based Source PDF page number.
  page: number;
  top: number;
  bottom: number;
}

// plain has no Sub-parts and never splits; mcq means every Sub-part holds an option list.
export type QuestionKind = 'plain' | 'structured' | 'mcq';

// A Sub-part of a Question, at the outermost level of Sub-part markers.
export interface PlannedSubPart {
  // The marker as it appears in the Source PDF, e.g. "(a)" or "1.".
  label: string;
  // Where the marker's line sits: 1-based page and its top, in points.
  page: number;
  top: number;
  // The Sub-part's content; the first also holds the stem, the last runs to the Question's end.
  regions: Region[];
  // Whether Working Space comes before this Sub-part, so it starts a piece of its own; always false for the first.
  split: boolean;
}

// A Question Margin found, and where its content sits in the Source PDF.
export interface PlannedQuestion {
  id: QuestionId;
  number: QuestionNumber;
  // The label as it appears in the Source PDF, e.g. "Question 3".
  labelText: string;
  // The Question's content in reading order; one Region per Source PDF page it touches.
  regions: Region[];
  kind: QuestionKind;
  // Empty for a plain Question.
  subParts: PlannedSubPart[];
  // Discarded in the editor: its content joins the Question before it, or the Front Matter.
  discarded: boolean;
  // Marked by the student by hand, so it can be renamed.
  byHand?: boolean;
}

export type RejectedReason = 'out-of-sequence' | 'not-at-line-start' | 'in-ignore-zone';

// Text that looked like a Question Label but was not accepted as one.
export interface RejectedCandidate {
  number: QuestionNumber;
  labelText: string;
  // Text of the whole line the match sits in.
  lineText: string;
  page: number;
  // Top of the line, in points from the top of the page.
  top: number;
  reason: RejectedReason;
}

// A band along the top or bottom edge of a page whose content never belongs to a Question.
export interface IgnoreZone {
  edge: 'top' | 'bottom';
  // How far the zone reaches in from its edge, in points.
  depth: number;
  // 1-based pages the zone applies to. Auto leaves a zone off pages where it would cut other content.
  pages: number[];
}

export interface IgnoreZones {
  // Where the zones came from: detected (auto) or the Rule Set's own (manual).
  mode: 'auto' | 'manual';
  zones: IgnoreZone[];
}

// The line that ended the last Question.
export interface EndMarkerMatch {
  // Text of the whole line.
  text: string;
  page: number;
  // Top of the line, in points from the top of the page.
  top: number;
}

// Everything before the first Question.
export interface FrontMatter {
  // 1-based pages that lie wholly before the first Question; copied unchanged.
  pages: number[];
  // Content above the first Question on its own page, if any.
  regions: Region[];
}

// Something about a Source PDF that may make its Worksheet wrong; the Worksheet is still built.
export interface PlanWarning {
  kind: 'two-column';
  // 1-based Source PDF pages the warning is about.
  pages: number[];
  // What to tell the student.
  message: string;
}

// What laying out a Worksheet needs from the Source PDF, kept so the editor can rebuild without reading it again.
export interface PlanLayout {
  // Worksheet page size in points: the size of the Source PDF's first page.
  pageSize: [number, number];
  // Printed extents on each Source PDF page (index = page - 1), so tall Regions split between lines.
  printed: { top: number; bottom: number }[][];
  // Each page's content band, between its Ignore Zones (index = page - 1), so moved boundaries can cut it again.
  bands: { top: number; bottom: number }[];
}

// Plain, serialisable description of what Margin found and decided.
export interface Plan {
  status: PlanStatus;
  // Human-readable reason when status is not "ok".
  message?: string;
  // Why the file can't be opened, when status is "invalid".
  invalidReason?: InvalidReason;
  pageCount: number;
  ignoreZones: IgnoreZones;
  // Null when the first Question starts at the top of the document.
  frontMatter: FrontMatter | null;
  endMarker: EndMarkerMatch | null;
  // The Questions in order, after the student's edits.
  questions: PlannedQuestion[];
  // The Questions as detection found them, before any edit; a rebuild applies the edits to these.
  detected: PlannedQuestion[];
  rejectedCandidates: RejectedCandidate[];
  warnings: PlanWarning[];
  // Set for every paper Margin could open, so Questions can be cut again or marked by hand.
  layout?: PlanLayout;
}

// What one Worksheet build needs besides the Source PDF's bytes.
export interface BuildRequest {
  ruleSet: RuleSet;
  options: WorksheetOptions;
  edits: EditorEdits;
  // The Plan from an earlier build, so a rebuild skips detection.
  plan?: Plan;
}

export interface BuildResult {
  plan: Plan;
  // The Worksheet, or null when no Worksheet could be built.
  worksheetPdf: Uint8Array | null;
}
