import type { WorkingSpaceAmount, WorkingSpaceStyle, WorksheetOptions } from '../engine';
import { WORKING_SPACE_WORDS } from '../workspace';

export const workingSpaceAmounts: { value: WorkingSpaceAmount; text: string }[] = (['quarter', 'half', 'full', 'page'] as const).map((value) => ({
  value,
  text: WORKING_SPACE_WORDS[value],
}));

export const workingSpaceStyles: { value: WorkingSpaceStyle; text: string }[] = [
  { value: 'blank', text: 'Blank' },
  { value: 'lined', text: 'Lined' },
  { value: 'grid', text: 'Grid' },
];

export function settingsSummary(options: WorksheetOptions): string {
  const amount = workingSpaceAmounts.find((a) => a.value === options.workingSpace)?.text ?? options.workingSpace;
  const style = workingSpaceStyles.find((s) => s.value === options.workingSpaceStyle)?.text ?? options.workingSpaceStyle;
  return `${amount}, ${style.toLowerCase()} · ${options.keepFrontMatter ? 'cover page kept' : 'no cover page'}`;
}
