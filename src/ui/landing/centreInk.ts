import { measureInk, onceFontsReady } from './fontInk';

interface Point {
  x: number;
  y: number;
}

function inkCentre(glyph: HTMLElement): Point | undefined {
  const ink = measureInk(glyph, glyph.textContent ?? '');
  if (!ink) return;
  const fontSize = parseFloat(getComputedStyle(glyph).fontSize);
  const origin = penPosition(glyph);
  return {
    x: origin.x + ((ink.right - ink.left) / 2) * fontSize,
    y: origin.y + ((ink.descent - ink.ascent) / 2) * fontSize,
  };
}

function penPosition(glyph: HTMLElement): Point {
  const baselineProbe = document.createElement('span');
  baselineProbe.style.display = 'inline-block';
  glyph.prepend(baselineProbe);
  const { left, bottom } = baselineProbe.getBoundingClientRect();
  baselineProbe.remove();
  return { x: left, y: bottom };
}

function centreOf(box: DOMRect): Point {
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

export function centreInk(glyph: HTMLElement) {
  const tile = glyph.parentElement;
  if (!tile) return;
  return onceFontsReady(() => {
    glyph.style.translate = '';
    const ink = inkCentre(glyph);
    if (!ink) return;
    const target = centreOf(tile.getBoundingClientRect());
    glyph.style.translate = `${target.x - ink.x}px ${target.y - ink.y}px`;
  });
}
