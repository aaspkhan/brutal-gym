import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'ta';
/** Two versions of the same thing, English first. */
export type Pair<T = string> = readonly [en: T, ta: T];

interface LangApi {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** t('English', 'தமிழ்') or t(pair) */
  t: { <T>(en: T, ta: T): T; <T>(pair: Pair<T>): T };
}

const Ctx = createContext<LangApi | null>(null);
const KEY = 'bf.lang';

export function LangProvider({ children }: { children: ReactNode }) {
  // Always English for the first render, so it matches the prerendered HTML.
  const [lang, set] = useState<Lang>('en');

  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch { /* private mode */ }
    if (saved === 'ta' || (!saved && navigator.language?.toLowerCase().startsWith('ta'))) set('ta');
  }, []);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = useCallback((l: Lang) => {
    set(l);
    try { localStorage.setItem(KEY, l); } catch { /* private mode */ }
  }, []);

  const api = useMemo<LangApi>(() => {
    const i = lang === 'ta' ? 1 : 0;
    const t = ((a: unknown, b?: unknown) => (b === undefined && Array.isArray(a) ? a[i] : i ? b : a)) as LangApi['t'];
    return { lang, setLang, t };
  }, [lang, setLang]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useLang() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLang needs LangProvider');
  return v;
}
