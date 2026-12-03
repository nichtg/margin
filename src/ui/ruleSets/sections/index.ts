import type { Component } from 'svelte';
import DefaultsSection from './DefaultsSection.svelte';
import NameSection from './NameSection.svelte';
import QuestionLabelSection from './QuestionLabelSection.svelte';
import SubPartsSection from './SubPartsSection.svelte';
import type { SectionProps } from './types';
import ZonesSection from './ZonesSection.svelte';

/**
 * The Rule Set editor's sections, top to bottom. To add one (Sub-parts, Ignore
 * Zones, End Marker, …), write a component taking `SectionProps` and list it
 * here; put any validation in `src/ruleSets/validate.ts`.
 */
export const editorSections: Component<SectionProps, {}, 'ruleSet'>[] = [
  NameSection,
  QuestionLabelSection,
  SubPartsSection,
  DefaultsSection,
  ZonesSection,
];
