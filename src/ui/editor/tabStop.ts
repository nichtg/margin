export function keepTabStop(toolbar: HTMLElement | null) {
  const buttons = [...(toolbar?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
  const usable = buttons.filter((b) => !b.disabled && b.getClientRects().length > 0);
  if (usable.length === 0 || usable.some((b) => b.tabIndex === 0)) return;
  for (const b of buttons) b.tabIndex = b === usable[0] ? 0 : -1;
}
