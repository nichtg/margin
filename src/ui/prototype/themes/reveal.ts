// PROTOTYPE, throwaway: fades an element in the first time it scrolls into view.
export function reveal(node: HTMLElement, index = 0) {
  node.classList.add('reveal');
  node.style.setProperty('--i', String(index));
  const io = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        node.classList.add('in');
        io.disconnect();
      }
    },
    { threshold: 0.15 },
  );
  io.observe(node);
  return { destroy: () => io.disconnect() };
}

// Svelte transitions run in script, so the reduced-motion CSS rule can't reach them; this zeroes their timing instead.
const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const ms = (n: number) => (still ? 0 : n);
