import { measureInEm, onceFontsLoad } from './fontMeasure';

const MEASURING_SIZE_PX = 100;
const OVER_CAP_EM = 0.05;
const UNDER_BASELINE_EM = 0.17;

interface Band {
  top: number;
  height: number;
}

function bandFor(words: HTMLElement): Band | undefined {
  const capital = measureInEm(words, 'H', MEASURING_SIZE_PX);
  if (!capital) return;
  return { top: capital.fontAscent - capital.ascent - OVER_CAP_EM, height: capital.ascent + OVER_CAP_EM + UNDER_BASELINE_EM };
}

export function highlighter(words: HTMLElement) {
  return onceFontsLoad(() => {
    const band = bandFor(words);
    if (!band) return;
    words.style.setProperty('--band-top', `${band.top}em`);
    words.style.setProperty('--band-height', `${band.height}em`);
  });
}
