import type { Component } from 'svelte';
import type { SectionKey } from '../summaries';
import DefaultsSection from './DefaultsSection.svelte';
import EndMarkerSection from './EndMarkerSection.svelte';
import IgnoreZonesSection from './IgnoreZonesSection.svelte';
import NameSection from './NameSection.svelte';
import QuestionLabelSection from './QuestionLabelSection.svelte';
import SubPartsSection from './SubPartsSection.svelte';
import type { SectionProps } from './types';

export interface EditorSection {
  key: SectionKey;
  title: string;
  component: Component<SectionProps, Record<string, never>, 'ruleSet'>;
}

// Rule Set mode's sections, top to bottom.
export const editorSections: EditorSection[] = [
  { key: 'name', title: 'Name', component: NameSection },
  { key: 'labels', title: 'Question labels', component: QuestionLabelSection },
  { key: 'parts', title: 'Sub-parts', component: SubPartsSection },
  { key: 'defaults', title: 'Defaults', component: DefaultsSection },
  { key: 'zones', title: 'Ignore zones', component: IgnoreZonesSection },
  { key: 'end', title: 'End marker', component: EndMarkerSection },
];
