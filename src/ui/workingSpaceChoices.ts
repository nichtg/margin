import type { WorkingSpaceAmount, WorkingSpaceStyle, WorksheetOptions } from '../engine';

export const workingSpaceAmounts: { value: WorkingSpaceAmount; text: string }[] = [
  { value: 'quarter', text: '¼ page' },
  { value: 'half', text: '½ page' },
  { value: 'full', text: '1 page' },
  { value: 'page', text: 'Own page' },
];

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
