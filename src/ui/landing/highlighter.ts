import { measureInk, onceFontsReady } from './fontInk';

const OVER_CAP_EM = 0.05;
const UNDER_BASELINE_EM = 0.17;

function bandFor(words: HTMLElement): { top: number; height: number } | undefined {
  const capital = measureInk(words, 'H');
  if (!capital) return;
  return { top: capital.fontAscent - capital.ascent - OVER_CAP_EM, height: capital.ascent + OVER_CAP_EM + UNDER_BASELINE_EM };
}

export function highlighter(words: HTMLElement) {
  return onceFontsReady(() => {
    const band = bandFor(words);
    if (!band) return;
    words.style.setProperty('--band-top', `${band.top}em`);
    words.style.setProperty('--band-height', `${band.height}em`);
  });
}
