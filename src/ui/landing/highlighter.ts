const MEASURING_SIZE_PX = 100;
const OVER_CAP_EM = 0.05;
const UNDER_BASELINE_EM = 0.17;

interface Band {
  top: number;
  height: number;
}

function capitalHeightEm(words: HTMLElement): { ascent: number; fontAscent: number } | undefined {
  const pen = document.createElement('canvas').getContext('2d');
  if (!pen) return;
  const style = getComputedStyle(words);
  pen.font = `${style.fontStyle} ${style.fontWeight} ${MEASURING_SIZE_PX}px ${style.fontFamily}`;
  const capital = pen.measureText('H');
  return {
    ascent: capital.actualBoundingBoxAscent / MEASURING_SIZE_PX,
    fontAscent: capital.fontBoundingBoxAscent / MEASURING_SIZE_PX,
  };
}

function bandFor(words: HTMLElement): Band | undefined {
  const capital = capitalHeightEm(words);
  if (!capital) return;
  return { top: capital.fontAscent - capital.ascent - OVER_CAP_EM, height: capital.ascent + OVER_CAP_EM + UNDER_BASELINE_EM };
}

export function highlighter(words: HTMLElement) {
  let live = true;
  document.fonts?.ready.then(() => {
    const band = live && bandFor(words);
    if (!band) return;
    words.style.setProperty('--band-top', `${band.top}em`);
    words.style.setProperty('--band-height', `${band.height}em`);
  });
  return { destroy: () => (live = false) };
}
