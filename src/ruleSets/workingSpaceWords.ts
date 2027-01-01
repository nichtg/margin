import type { WorkingSpaceAmount } from '../engine';

export const WORKING_SPACE_WORDS: Record<WorkingSpaceAmount, string> = {
  quarter: '¼ page',
  half: '½ page',
  page: '1 page',
  full: '2 pages',
};

const amounts = Object.values(WORKING_SPACE_WORDS);

export const EVERY_WORKING_SPACE_AMOUNT = `${amounts.slice(0, -1).join(', ')} or ${amounts.at(-1)}`;
