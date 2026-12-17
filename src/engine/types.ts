import type { InvalidReason } from './fileMessages';

export type { InvalidReason };

export type NumberStyle = '1' | '1.' | '1)' | '(1)' | 'roman';
export type WorkingSpaceAmount = 'page' | 'quarter' | 'half' | 'full';
export type WorkingSpaceStyle = 'blank' | 'lined' | 'grid';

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
  subPartStyles: string[];
  ignoreZones: { mode: 'auto' } | { mode: 'manual'; top: number; bottom: number };
  endMarker: { mode: 'auto' } | { mode: 'manual'; text: string } | { mode: 'none' };
  splitPolicy: { structured: boolean; mcq: boolean };
  defaults: { workingSpace: WorkingSpaceAmount; keepFrontMatter: boolean };
}

export interface WorksheetOptions {
  workingSpace: WorkingSpaceAmount;
  workingSpaceStyle: WorkingSpaceStyle;
  keepFrontMatter: boolean;
}

export type QuestionNumber = string;

export type QuestionId = string;

export interface PagePosition {
  page: number;
  top: number;
}

export interface QuestionEdit {
  subPartSplits?: Record<number, boolean>;
  discarded?: boolean;
  start?: PagePosition;
  end?: PagePosition;
}

export interface QuestionName {
  number: QuestionNumber;
  labelText: string;
}

export interface AddedQuestion {
  id: QuestionId;
  name?: QuestionName;
  start: PagePosition;
  end: PagePosition;
  from?: QuestionId;
  byHand?: boolean;
  parts?: PagePosition[];
}

export interface EditorEdits {
  questions?: Record<QuestionId, QuestionEdit>;
  added?: AddedQuestion[];
}

export type PlanStatus = 'ok' | 'unreadable' | 'no-questions' | 'invalid';

export interface Band {
  top: number;
  bottom: number;
}

export interface Region extends Band {
  page: number;
}

export type QuestionKind = 'plain' | 'structured' | 'mcq';

export interface PlannedSubPart {
  label: string;
  page: number;
  top: number;
  regions: Region[];
  split: boolean;
}

export interface PlannedQuestion {
  id: QuestionId;
  number: QuestionNumber;
  labelText: string;
  regions: Region[];
  kind: QuestionKind;
  subParts: PlannedSubPart[];
  discarded: boolean;
  byHand?: boolean;
}

export type RejectedReason = 'out-of-sequence' | 'not-at-line-start' | 'in-ignore-zone';

export interface RejectedCandidate {
  number: QuestionNumber;
  labelText: string;
  lineText: string;
  page: number;
  top: number;
  reason: RejectedReason;
}

export interface LabelFix {
  word?: string;
  symbol?: string;
}

export interface NearMiss {
  labelText: string;
  word: string;
  number: QuestionNumber;
  symbol: string;
  lineText: string;
  page: number;
  top: number;
  bottom: number;
  left: number;
  right: number;
  fix: LabelFix | null;
}

export interface IgnoreZone {
  edge: 'top' | 'bottom';
  depth: number;
  pages: number[];
}

export interface IgnoreZones {
  mode: 'auto' | 'manual';
  zones: IgnoreZone[];
}

export interface EndMarkerMatch {
  text: string;
  page: number;
  top: number;
}

export interface FrontMatter {
  pages: number[];
  regions: Region[];
}

export interface PlanWarning {
  kind: 'two-column';
  pages: number[];
  message: string;
}

export interface PlanLayout {
  pageSize: [number, number];
  printed: Band[][];
  bands: Band[];
}

export interface Plan {
  status: PlanStatus;
  message?: string;
  invalidReason?: InvalidReason;
  pageCount: number;
  ignoreZones: IgnoreZones;
  frontMatter: FrontMatter | null;
  endMarker: EndMarkerMatch | null;
  questions: PlannedQuestion[];
  detected: PlannedQuestion[];
  rejectedCandidates: RejectedCandidate[];
  nearMisses: NearMiss[];
  warnings: PlanWarning[];
  layout?: PlanLayout;
}

export interface BuildRequest {
  ruleSet: RuleSet;
  options: WorksheetOptions;
  edits: EditorEdits;
  previousPlan?: Plan;
}

export interface BuildResult {
  plan: Plan;
  worksheetPdf: Uint8Array | null;
}
