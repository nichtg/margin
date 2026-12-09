export interface InkEm {
  left: number;
  right: number;
  ascent: number;
  descent: number;
  fontAscent: number;
}

export function measureInEm(element: HTMLElement, text: string, measuringSizePx: number): InkEm | undefined {
  const pen = document.createElement('canvas').getContext('2d');
  if (!pen) return;
  const style = getComputedStyle(element);
  pen.font = `${style.fontStyle} ${style.fontWeight} ${measuringSizePx}px ${style.fontFamily}`;
  const metrics = pen.measureText(text);
  const em = (measured: number) => measured / measuringSizePx;
  return {
    left: em(metrics.actualBoundingBoxLeft),
    right: em(metrics.actualBoundingBoxRight),
    ascent: em(metrics.actualBoundingBoxAscent),
    descent: em(metrics.actualBoundingBoxDescent),
    fontAscent: em(metrics.fontBoundingBoxAscent),
  };
}

export function onceFontsLoad(apply: () => void) {
  let live = true;
  document.fonts?.ready.then(() => {
    if (live) apply();
  });
  return { destroy: () => (live = false) };
}
