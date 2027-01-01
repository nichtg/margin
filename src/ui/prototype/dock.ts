// PROTOTYPE, throwaway, round two: selected-button styles, label choices and a preview like the Question Editor, on the real screens.
import { samplePaperBytes } from '../ruleSets/samplePaper';
import { proto } from './state.svelte';
import './selectedStyles.css';

const SELECTED: Record<string, string> = { today: 'Today', A: 'A Pencil', B: 'B Ribbon', E: 'E Pale ribbon', F: 'F Pencil + highlighter' };
const LABELS: Record<string, string> = { buttons: 'Buttons', list: 'Checkbox list', dropdown: 'Dropdown' };
const BAR: Record<string, string> = { today: 'Today', new: 'New' };
const PREVIEW: Record<string, string> = { today: 'Today', fill: 'Fill width', editor: 'Like question editor' };

const root = document.documentElement;
const params = new URLSearchParams(location.search);
const dock = document.createElement('div');
dock.className = 'proto-dock';
dock.setAttribute('role', 'group');
dock.setAttribute('aria-label', 'Prototype switcher');

function button(text: string, onclick: () => void, into: HTMLElement = dock) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.onclick = onclick;
  into.append(b);
  return b;
}

function choice(label: string, key: keyof typeof proto, options: Record<string, string>) {
  const group = document.createElement('span');
  group.className = 'group';
  group.textContent = label;
  dock.append(group);
  const buttons = Object.entries(options).map(([value, text]) => [value, button(text, () => pick(value), group)] as const);
  function pick(value: string) {
    root.dataset[key] = value;
    proto[key] = value;
    for (const [v, b] of buttons) b.setAttribute('aria-pressed', String(v === value));
    const url = new URL(location.href);
    url.searchParams.set(key, value);
    history.replaceState(history.state, '', url);
  }
  const asked = params.get(key);
  pick(asked && asked in options ? asked : proto[key]);
}

choice('Selected buttons', 'selected', SELECTED);
choice('Label choices', 'labels', LABELS);
choice('Preview', 'preview', PREVIEW);
choice('Toolbar and switch', 'bar', BAR);

const load = button('Load 3 sample papers', () => {
  const data = new DataTransfer();
  for (const name of ['midterm-2024.pdf', 'final-2024.pdf', 'final-2025.pdf']) data.items.add(new File([samplePaperBytes() as BlobPart], name, { type: 'application/pdf' }));
  document.querySelector('.drop')?.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }));
});
new MutationObserver(() => (load.hidden = !document.querySelector('.drop'))).observe(document.body, { childList: true, subtree: true });

const fold = button('', () => setSmall(!dock.classList.contains('small')));
fold.classList.add('fold');
function setSmall(small: boolean) {
  dock.classList.toggle('small', small);
  fold.textContent = small ? 'Prototype options' : 'Hide';
}
setSmall(innerWidth < 900);
document.body.append(dock);
