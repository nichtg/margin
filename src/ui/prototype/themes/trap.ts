// PROTOTYPE, throwaway: keeps Tab inside a dialog or sheet, closes it on Escape, and hands focus back to the opener on close.
const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea, [tabindex]:not([tabindex="-1"])';

export function trap(node: HTMLElement, onescape: () => void) {
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  let close = onescape;
  const items = () => [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((e) => e.offsetParent !== null);
  // Whatever is marked data-autofocus (the dialog itself, or one control in it) gets focus, else the first control.
  queueMicrotask(() => (node.hasAttribute('data-autofocus') ? node : (node.querySelector<HTMLElement>('[data-autofocus]') ?? items()[0] ?? node)).focus());

  function key(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    const list = items();
    if (!list.length) return;
    const first = list[0];
    const last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  node.addEventListener('keydown', key);
  return {
    update: (fn: () => void) => (close = fn),
    destroy() {
      node.removeEventListener('keydown', key);
      if (opener?.isConnected) opener.focus();
    },
  };
}
