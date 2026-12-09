const DURATION_MS = 240;
const FADE_IN_START_FRACTION = 0.15;
const FADE_OUT_END_FRACTION = 0.6;
const CLOSING = 'closing';

export function unfold(details: HTMLDetailsElement) {
  const summary = details.querySelector('summary')!;
  const answer = summary.nextElementSibling as HTMLElement;
  let running: Animation[] = [];
  let shownOpen = details.open;

  function onClick(event: MouseEvent) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();
    animateTo(!shownOpen);
  }

  function followBrowserToggle() {
    if (running.length === 0) shownOpen = details.open;
  }

  function animateTo(opening: boolean) {
    const fromHeight = details.offsetHeight;
    const fromOpacity = running.length > 0 ? Number(getComputedStyle(answer).opacity) : opening ? 0 : 1;
    settle();
    shownOpen = opening;
    details.open = true;
    details.classList.toggle(CLOSING, !opening);
    const toHeight = opening ? details.offsetHeight : closedHeight(details, summary);
    details.style.overflow = 'hidden';

    const easing = getComputedStyle(details).getPropertyValue('--ease-out').trim() || 'ease-out';
    const height = details.animate({ height: [`${fromHeight}px`, `${toHeight}px`] }, { duration: DURATION_MS, easing });
    running = [height, answer.animate(fadeKeyframes(opening, fromOpacity), { duration: DURATION_MS, fill: 'both' })];
    height.onfinish = () => {
      details.open = opening;
      settle();
    };
  }

  function settle() {
    for (const animation of running) animation.cancel();
    running = [];
    details.style.overflow = '';
    details.classList.remove(CLOSING);
  }

  summary.addEventListener('click', onClick);
  details.addEventListener('toggle', followBrowserToggle);
  return {
    destroy() {
      summary.removeEventListener('click', onClick);
      details.removeEventListener('toggle', followBrowserToggle);
      settle();
    },
  };
}

function closedHeight(details: HTMLDetailsElement, summary: HTMLElement): number {
  const bottomRule = details.offsetHeight - details.clientHeight;
  return summary.offsetHeight + bottomRule;
}

function fadeKeyframes(opening: boolean, fromOpacity: number): Keyframe[] {
  return opening
    ? [{ opacity: fromOpacity }, { opacity: fromOpacity, offset: FADE_IN_START_FRACTION }, { opacity: 1 }]
    : [{ opacity: fromOpacity }, { opacity: 0, offset: FADE_OUT_END_FRACTION }, { opacity: 0 }];
}
