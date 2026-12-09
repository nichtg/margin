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
  const pen = document.createElement('canvas').getContext('2d');
  if (!pen) return;
  const style = getComputedStyle(glyph);
  pen.font = `${style.fontStyle} ${style.fontWeight} ${MEASURING_SIZE_PX}px ${style.fontFamily}`;
  const metrics = pen.measureText(glyph.textContent ?? '');
  const px = (measured: number) => (measured / MEASURING_SIZE_PX) * parseFloat(style.fontSize);

  const box = glyph.getBoundingClientRect();
  const inkCentreX = (px(metrics.actualBoundingBoxRight) - px(metrics.actualBoundingBoxLeft)) / 2;
  const inkCentreY =
    baselineFromTop(glyph) - (px(metrics.actualBoundingBoxAscent) - px(metrics.actualBoundingBoxDescent)) / 2;

  return { x: box.width / 2 - inkCentreX, y: box.height / 2 - inkCentreY };
}

export function centreInk(glyph: HTMLElement) {
  let live = true;
  const apply = () => {
    if (!live) return;
    const offset = inkOffset(glyph);
    if (offset) glyph.style.translate = `${offset.x}px ${offset.y}px`;
  };
  document.fonts?.ready.then(apply);
  return { destroy: () => (live = false) };
}
