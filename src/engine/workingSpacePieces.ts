import type { PlannedQuestion, Region } from './types';

export function workingSpacePieces(q: PlannedQuestion): Region[][] {
  const pieces: Region[][] = [];
  for (const s of q.subParts) {
    if (s.split || !pieces.length) pieces.push([...s.regions]);
    else pieces[pieces.length - 1] = joinRegions(pieces[pieces.length - 1], s.regions);
  }
  return pieces.length > 1 ? pieces : [q.regions];
}

function joinRegions(regions: Region[], more: Region[]): Region[] {
  const joined = [...regions];
  for (const r of more) {
    const last = joined[joined.length - 1];
    if (last.page === r.page) joined[joined.length - 1] = { ...last, bottom: r.bottom };
    else joined.push(r);
  }
  return joined;
}
