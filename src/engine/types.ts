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
 * Plain, serialisable description of what Margin found and decided.
 * Later tickets extend this (Front Matter, Ignore Zones, End Marker,
 * Questions, rejected candidates, warnings).
 */
export interface Plan {
  status: PlanStatus;
  /** Human-readable reason when status is not "ok". */
  message?: string;
  pageCount: number;
}

export interface BuildResult {
  plan: Plan;
  /** The Worksheet, or null when no Worksheet could be built. */
  worksheetPdf: Uint8Array | null;
}
