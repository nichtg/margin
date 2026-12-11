import type { WorkingSpaceAmount } from '../engine';

export const WORKING_SPACE_WORDS: Record<WorkingSpaceAmount, string> = {
  quarter: '¼ page',
  half: '½ page',
  full: 'Full',
  page: 'Own page',
};

const amounts = Object.values(WORKING_SPACE_WORDS);

export const EVERY_WORKING_SPACE_AMOUNT = `${amounts.slice(0, -1).join(', ')} or ${amounts.at(-1)}`;
