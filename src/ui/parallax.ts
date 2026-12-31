import { useEffect, useRef } from 'react';

/**
 * Feeds --mx / --my (pointer, -1..1) and --sy (scroll position, -1..1) to an element,
 * so its layers can slide at different depths in plain CSS.
 */
export function useParallax<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0, seen = false, tx = 0, ty = 0, x = 0, y = 0;
    const paint = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const s = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight));
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      el.style.setProperty('--sy', s.toFixed(4));
      el.style.setProperty('--mx', x.toFixed(4));
      el.style.setProperty('--my', y.toFixed(4));
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.004) ask();
    };
    const ask = () => { if (seen && !raf) raf = requestAnimationFrame(paint); };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
      ask();
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; ask(); });
    io.observe(el);
    addEventListener('scroll', ask, { passive: true });
    addEventListener('pointermove', move, { passive: true });
    return () => { io.disconnect(); cancelAnimationFrame(raf); removeEventListener('scroll', ask); removeEventListener('pointermove', move); };
  }, []);
  return ref;
}
