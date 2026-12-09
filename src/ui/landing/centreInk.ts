const MEASURING_SIZE_PX = 100;

interface Offset {
  x: number;
  y: number;
}

function inkOffset(glyph: HTMLElement): Offset | undefined {
  const pen = document.createElement('canvas').getContext('2d');
  if (!pen) return;
  const style = getComputedStyle(glyph);
  pen.font = `${style.fontStyle} ${style.fontWeight} ${MEASURING_SIZE_PX}px ${style.fontFamily}`;
  const metrics = pen.measureText(glyph.textContent ?? '');
  const px = (measured: number) => (measured / MEASURING_SIZE_PX) * parseFloat(style.fontSize);

  const inkCentreX = (px(metrics.actualBoundingBoxRight) - px(metrics.actualBoundingBoxLeft)) / 2;
  const lineHeight = glyph.getBoundingClientRect().height;
  const fontAscent = px(metrics.fontBoundingBoxAscent);
  const fontDescent = px(metrics.fontBoundingBoxDescent);
  const baseline = (lineHeight - fontAscent - fontDescent) / 2 + fontAscent;
  const inkCentreY = baseline - (px(metrics.actualBoundingBoxAscent) - px(metrics.actualBoundingBoxDescent)) / 2;

  return { x: px(metrics.width) / 2 - inkCentreX, y: lineHeight / 2 - inkCentreY };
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
