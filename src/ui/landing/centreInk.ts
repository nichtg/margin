import { measureInEm, onceFontsLoad } from './fontMeasure';

const MEASURING_SIZE_PX = 1000;

interface Offset {
  x: number;
  y: number;
}

function baselineFromTop(glyph: HTMLElement): number {
  const probe = document.createElement('span');
  probe.style.cssText = 'display: inline-block; width: 0; height: 0; vertical-align: baseline';
  glyph.append(probe);
  const baseline = probe.getBoundingClientRect().top - glyph.getBoundingClientRect().top;
  probe.remove();
  return baseline;
}

function inkOffset(glyph: HTMLElement): Offset | undefined {
  const ink = measureInEm(glyph, glyph.textContent ?? '', MEASURING_SIZE_PX);
  if (!ink) return;
  const px = (em: number) => em * parseFloat(getComputedStyle(glyph).fontSize);

  const box = glyph.getBoundingClientRect();
  const inkCentreX = (px(ink.right) - px(ink.left)) / 2;
  const inkCentreY = baselineFromTop(glyph) - (px(ink.ascent) - px(ink.descent)) / 2;

  return { x: box.width / 2 - inkCentreX, y: box.height / 2 - inkCentreY };
}

export function centreInk(glyph: HTMLElement) {
  return onceFontsLoad(() => {
    const offset = inkOffset(glyph);
    if (offset) glyph.style.translate = `${offset.x}px ${offset.y}px`;
  });
}
