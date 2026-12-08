const OPEN_MS = 240;
const CLOSE_MS = 220;
const FADE_IN_DELAY_MS = 40;
const FADE_OUT_MS = 140;
const CLOSING = 'closing';

export function unfold(details: HTMLDetailsElement) {
  const summary = details.querySelector('summary')!;
  const answer = summary.nextElementSibling as HTMLElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let animations: Animation[] = [];
  let shownOpen = details.open;

  function onClick(event: MouseEvent) {
    if (reducedMotion.matches) return;
    event.preventDefault();
    animateTo(!shownOpen);
  }

  function onToggle() {
    if (details.open === shownOpen || details.classList.contains(CLOSING)) return;
    settle();
    shownOpen = details.open;
  }

  function animateTo(opening: boolean) {
    const from = details.offsetHeight;
    const opacityFrom = animations.length > 0 ? Number(getComputedStyle(answer).opacity) : opening ? 0 : 1;
    settle();
    shownOpen = opening;
    details.open = true;
    details.classList.toggle(CLOSING, !opening);
    const to = opening ? details.offsetHeight : closedHeight(details, summary);
    details.style.overflow = 'hidden';

    const timing = { duration: opening ? OPEN_MS : CLOSE_MS, easing: getComputedStyle(details).getPropertyValue('--ease-out').trim() };
    const height = details.animate({ height: [`${from}px`, `${to}px`] }, timing);
    animations = [height, answer.animate(fadeKeyframes(opening, opacityFrom), { duration: timing.duration, fill: 'both' })];
    height.onfinish = () => {
      details.open = opening;
      settle();
    };
  }

  function settle() {
    for (const animation of animations) animation.cancel();
    animations = [];
    details.style.overflow = '';
    details.classList.remove(CLOSING);
  }

  summary.addEventListener('click', onClick);
  details.addEventListener('toggle', onToggle);
  return {
    destroy() {
      summary.removeEventListener('click', onClick);
      details.removeEventListener('toggle', onToggle);
      settle();
    },
  };
}

function closedHeight(details: HTMLDetailsElement, summary: HTMLElement) {
  const bottomRule = details.offsetHeight - details.clientHeight;
  return summary.offsetHeight + bottomRule;
}

function fadeKeyframes(opening: boolean, opacityFrom: number): Keyframe[] {
  return opening
    ? [{ opacity: opacityFrom }, { opacity: opacityFrom, offset: FADE_IN_DELAY_MS / OPEN_MS }, { opacity: 1 }]
    : [{ opacity: opacityFrom }, { opacity: 0, offset: FADE_OUT_MS / CLOSE_MS }, { opacity: 0 }];
}
