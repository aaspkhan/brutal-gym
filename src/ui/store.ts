import { useCallback, useEffect, useRef, useState } from 'react';

const PREFIX = 'bf.';
const bus = typeof window === 'undefined' ? null : new EventTarget();

export function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function write<T>(key: string, value: T) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
  bus?.dispatchEvent(new CustomEvent(key, { detail: value }));
}

/** State kept on this phone only. Every component using the same key stays in step. */
export function useStored<T>(key: string, initial: T) {
  const [value, set] = useState<T>(() => (typeof window === 'undefined' ? initial : read(key, initial)));
  const now = useRef(value);
  now.current = value;

  useEffect(() => {
    const on = (e: Event) => set((e as CustomEvent<T>).detail);
    bus?.addEventListener(key, on);
    return () => bus?.removeEventListener(key, on);
  }, [key]);

  const update = useCallback((next: T | ((prev: T) => T)) => {
    const v = typeof next === 'function' ? (next as (p: T) => T)(now.current) : next;
    now.current = v;
    write(key, v);
  }, [key]);

  return [value, update] as const;
}

/** Local calendar day as YYYY-MM-DD. */
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
