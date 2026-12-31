import { useCallback, useEffect, useRef, useState } from 'react';
import { buzz, sound } from '../ui/sound';

/** Keeps the phone awake while something is running. */
export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null, dead = false;
    const get = () => navigator.wakeLock.request('screen').then((l) => { if (dead) void l.release(); else lock = l; }).catch(() => {});
    const back = () => { if (document.visibilityState === 'visible') void get(); };
    void get();
    document.addEventListener('visibilitychange', back);
    return () => { dead = true; document.removeEventListener('visibilitychange', back); void lock?.release(); };
  }, [on]);
}

export interface Step { kind: 'ready' | 'work' | 'rest'; secs: number; round: number }

/**
 * Runs a list of steps against the real clock, so it stays right even if the
 * phone slows the page down. Beeps the last three seconds of every step.
 */
export function useRunner() {
  const [steps, setSteps] = useState<Step[]>([]);
  const [at, setAt] = useState(0);
  const [left, setLeft] = useState(0);
  const [state, setState] = useState<'idle' | 'run' | 'pause' | 'done'>('idle');
  const end = useRef(0), beeped = useRef(0), pos = useRef(0);

  const begin = useCallback((list: Step[]) => {
    if (!list.length) return;
    setSteps(list);
    setAt(0);
    pos.current = 0;
    beeped.current = 0;
    end.current = Date.now() + list[0].secs * 1000;
    setLeft(list[0].secs);
    setState('run');
    sound.beep('tick');
  }, []);
  const stop = useCallback(() => { setState('idle'); setSteps([]); setLeft(0); setAt(0); }, []);
  const pause = useCallback(() => setState((s) => (s === 'run' ? 'pause' : s)), []);
  const resume = useCallback(() => { end.current = Date.now() + left * 1000; setState('run'); }, [left]);
  const add = useCallback((secs: number) => { end.current += secs * 1000; setLeft((l) => Math.max(0, l + secs)); }, []);

  useEffect(() => {
    if (state !== 'run') return;
    const id = setInterval(() => {
      let l = (end.current - Date.now()) / 1000;
      while (l <= 0) {
        const n = pos.current + 1;
        if (n >= steps.length) {
          sound.beep('done');
          buzz([200, 90, 200, 90, 320]);
          setLeft(0);
          setState('done');
          return;
        }
        pos.current = n;
        beeped.current = 0;
        end.current += steps[n].secs * 1000;
        l = (end.current - Date.now()) / 1000;
        if (l > 0) { sound.beep(steps[n].kind === 'rest' ? 'rest' : 'go'); buzz(steps[n].kind === 'rest' ? 120 : [90, 60, 90]); }
        setAt(n);
      }
      const c = Math.ceil(l);
      if (c <= 3 && c !== beeped.current) { beeped.current = c; sound.beep('tick'); }
      setLeft(l);
    }, 100);
    return () => clearInterval(id);
  }, [state, steps]);

  useAwake(state === 'run');
  return { steps, at, step: steps[at], left, state, begin, stop, pause, resume, add };
}

export const mmss = (s: number) => {
  const n = Math.max(0, Math.ceil(s));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
};
