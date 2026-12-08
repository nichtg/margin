const MEASURING_SIZE_PX = 100;

export interface InkEm {
  left: number;
  right: number;
  ascent: number;
  descent: number;
  fontAscent: number;
}

export function measureInk(element: HTMLElement, text: string): InkEm | undefined {
  const pen = document.createElement('canvas').getContext('2d');
  if (!pen) return;
  const style = getComputedStyle(element);
  pen.font = `${style.fontStyle} ${style.fontWeight} ${MEASURING_SIZE_PX}px ${style.fontFamily}`;
  const ink = pen.measureText(text);
  const em = (px: number) => px / MEASURING_SIZE_PX;
  return {
    left: em(ink.actualBoundingBoxLeft),
    right: em(ink.actualBoundingBoxRight),
    ascent: em(ink.actualBoundingBoxAscent),
    descent: em(ink.actualBoundingBoxDescent),
    fontAscent: em(ink.fontBoundingBoxAscent),
  };
}

export function onceFontsReady(apply: () => void) {
  if (!document.fonts) return;
  let live = true;
  document.fonts.ready.then(() => {
    if (live) apply();
  });
  return { destroy: () => (live = false) };
}
