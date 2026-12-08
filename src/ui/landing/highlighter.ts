const MEASURING_SIZE_PX = 100;
const OVER_CAP_EM = 0.05;
const UNDER_BASELINE_EM = 0.17;

function bandFor(words: HTMLElement): { top: number; height: number } | undefined {
  const pen = document.createElement('canvas').getContext('2d');
  if (!pen) return;
  const style = getComputedStyle(words);
  pen.font = `${style.fontStyle} ${style.fontWeight} ${MEASURING_SIZE_PX}px ${style.fontFamily}`;
  const capital = pen.measureText('H');
  const ascent = capital.fontBoundingBoxAscent / MEASURING_SIZE_PX;
  const capHeight = capital.actualBoundingBoxAscent / MEASURING_SIZE_PX;
  return { top: ascent - capHeight - OVER_CAP_EM, height: capHeight + OVER_CAP_EM + UNDER_BASELINE_EM };
}

export function highlighter(words: HTMLElement) {
  if (!document.fonts) return;
  let live = true;
  document.fonts.ready.then(() => {
    const band = live && bandFor(words);
    if (!band) return;
    words.style.setProperty('--band-top', `${band.top}em`);
    words.style.setProperty('--band-height', `${band.height}em`);
  });
  return { destroy: () => (live = false) };
}
