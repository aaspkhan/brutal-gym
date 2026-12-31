/** Switch to a tool from anywhere on the page: the Toolkit listens to the hash. */
export const openTool = (id: string) => {
  if (location.hash === `#tool-${id}`) dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = `tool-${id}`;
};

/**
 * For links that open the page at some section: go there, and stay there while
 * fonts and the language settle above it. Any touch hands control back.
 */
export const land = (el: Element) => {
  const to = () => el.scrollIntoView({ block: 'start', behavior: 'instant' });
  to();
  const ids = [120, 450, 1000, 1700].map((ms) => window.setTimeout(to, ms));
  const free = () => ids.forEach(clearTimeout);
  for (const k of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(k, free, { once: true, passive: true });
};
