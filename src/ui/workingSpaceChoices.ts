import type { WorkingSpaceAmount, WorkingSpaceStyle } from '../engine';

/** Working Space amounts as the student sees them, in menu order. */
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
