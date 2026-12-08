interface Point {
  x: number;
  y: number;
}

const MEASURING_SIZE_PX = 100;

function inkCentre(glyph: HTMLElement): Point | undefined {
  const pen = document.createElement('canvas').getContext('2d');
  if (!pen) return;
  const style = getComputedStyle(glyph);
  const text = glyph.textContent ?? '';
  pen.font = `${style.fontStyle} ${style.fontWeight} ${MEASURING_SIZE_PX}px ${style.fontFamily}`;
  const ink = pen.measureText(text);
  const scale = parseFloat(style.fontSize) / MEASURING_SIZE_PX;
  const origin = penPosition(glyph);
  return {
    x: origin.x + ((ink.actualBoundingBoxRight - ink.actualBoundingBoxLeft) / 2) * scale,
    y: origin.y + ((ink.actualBoundingBoxDescent - ink.actualBoundingBoxAscent) / 2) * scale,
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
  if (!tile || !document.fonts) return;
  let live = true;
  document.fonts.ready.then(() => {
    if (!live) return;
    glyph.style.translate = '';
    const ink = inkCentre(glyph);
    if (!ink) return;
    const target = centreOf(tile.getBoundingClientRect());
    glyph.style.translate = `${target.x - ink.x}px ${target.y - ink.y}px`;
  });
  return { destroy: () => (live = false) };
}
