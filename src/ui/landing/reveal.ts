export function reveal(node: HTMLElement, index = 0) {
  if (typeof IntersectionObserver !== 'function') return;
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
