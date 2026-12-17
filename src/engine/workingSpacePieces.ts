import type { PlannedQuestion, Region } from './types';

export interface WorkingSpacePiece {
  regions: Region[];
  label: string;
}

export function workingSpacePieces(q: PlannedQuestion): Region[][] {
  return labelledWorkingSpacePieces(q).map((piece) => piece.regions);
}

export function labelledWorkingSpacePieces(q: PlannedQuestion): WorkingSpacePiece[] {
  const pieces: WorkingSpacePiece[] = [];
  for (const s of q.subParts) {
    if (s.split || !pieces.length) pieces.push({ regions: [...s.regions], label: `${q.number}(${s.label.replace(/[^\p{L}\p{N}]/gu, '')})` });
    else pieces[pieces.length - 1].regions = joinRegions(pieces[pieces.length - 1].regions, s.regions);
  }
  return pieces.length > 1 ? pieces : [{ regions: q.regions, label: q.number }];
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
