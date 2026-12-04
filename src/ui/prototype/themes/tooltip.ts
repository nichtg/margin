// PROTOTYPE, throwaway: a delayed tooltip for icon buttons. It shows after 400ms on mouse hover or keyboard focus.
// Never on touch screens ((hover: none)): there it would cover what the finger just tapped, so disabled actions say why inline.
export interface Tip {
  text: string;
  keys?: string;
  place?: 'below' | 'above' | 'below-end';
  // Skips the tooltip while this element inside the button is visible: a button that shows its label needs no tooltip.
  unless?: string;
}

const DELAY = 400;
const touchOnly = () => matchMedia('(hover: none)').matches;

export function tooltip(node: HTMLElement, tip: Tip) {
  let current = tip;
  let el: HTMLDivElement | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const id = `tip-${Math.random().toString(36).slice(2, 8)}`;

  function apply() {
    if (current.keys) node.setAttribute('aria-keyshortcuts', current.keys);
    else node.removeAttribute('aria-keyshortcuts');
  }

  function show() {
    hide();
    const label = current.unless ? node.querySelector<HTMLElement>(current.unless) : null;
    if (label && label.offsetParent !== null) return;
    el = document.createElement('div');
    el.className = 'tip';
    el.id = id;
    el.setAttribute('role', 'tooltip');
    el.textContent = current.text;
    if (current.keys) {
      const k = document.createElement('kbd');
      k.textContent = current.keys;
      el.append(k);
    }
    document.body.append(el);
    node.setAttribute('aria-describedby', id);
    // Places the tip centred under (or over) the button, kept 8px inside the viewport.
    const r = node.getBoundingClientRect();
    const t = el.getBoundingClientRect();
    const below = current.place !== 'above' && r.bottom + 8 + t.height < innerHeight;
    // "below-end" lines the tip up with the button's right edge, so a tip at the toolbar's far end stays over the canvas, clear of the panel beside it.
    const ideal = current.place === 'below-end' ? r.right - t.width : r.left + r.width / 2 - t.width / 2;
    const left = Math.min(Math.max(8, ideal), innerWidth - t.width - 8);
    el.style.left = `${left}px`;
    el.style.top = `${below ? r.bottom + 8 : r.top - 8 - t.height}px`;
    el.dataset.side = below ? 'below' : 'above';
    requestAnimationFrame(() => el?.classList.add('in'));
  }

  function hide() {
    clearTimeout(timer);
    el?.remove();
    el = null;
    node.removeAttribute('aria-describedby');
  }

  function later() {
    clearTimeout(timer);
    timer = setTimeout(show, DELAY);
  }

  function enter(e: PointerEvent) {
    if (e.pointerType === 'mouse' && !touchOnly()) later();
  }
  function focus() {
    if (node.matches(':focus-visible') && !touchOnly()) later();
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'Escape') hide();
  }

  apply();
  node.addEventListener('pointerenter', enter);
  node.addEventListener('pointerleave', hide);
  node.addEventListener('pointerdown', hide);
  node.addEventListener('focus', focus);
  node.addEventListener('blur', hide);
  node.addEventListener('keydown', key);

  return {
    update(next: Tip) {
      current = next;
      apply();
      if (el) show();
    },
    destroy() {
      hide();
      node.removeEventListener('pointerenter', enter);
      node.removeEventListener('pointerleave', hide);
      node.removeEventListener('pointerdown', hide);
      node.removeEventListener('focus', focus);
      node.removeEventListener('blur', hide);
      node.removeEventListener('keydown', key);
    },
  };
}

// Splits a file name so the end, which tells similar papers apart, never truncates.
export function splitName(name: string): [string, string] {
  const words = name.split(' ');
  const two = words.slice(-2).join(' ');
  const tail = words.length > 2 && two.length <= 16 ? two : (words.at(-1) ?? name);
  return [name.slice(0, name.length - tail.length).trimEnd(), tail];
}
