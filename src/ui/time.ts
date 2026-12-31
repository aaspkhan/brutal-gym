import { useEffect, useState } from 'react';
import { BATCHES, SUNDAY, type Batch } from '../config/site';

export interface GymTime { day: number; h: number }

/** The clock in Cuddalore, wherever the visitor is. */
export const istNow = (d = new Date()): GymTime => {
  const x = new Date(d.getTime() + 330 * 60_000);
  return { day: x.getUTCDay(), h: x.getUTCHours() + x.getUTCMinutes() / 60 };
};

export type GymStatus =
  | { open: true; batch: Batch | null; until: number }
  | { open: false; next: Batch | null; from: number; tomorrow: boolean };

export function gymStatus({ day, h }: GymTime): GymStatus {
  if (day === 0) {
    if (h >= SUNDAY.from && h < SUNDAY.to) return { open: true, batch: null, until: SUNDAY.to };
    if (h < SUNDAY.from) return { open: false, next: null, from: SUNDAY.from, tomorrow: false };
    return { open: false, next: BATCHES[0], from: BATCHES[0].from, tomorrow: true };
  }
  const now = BATCHES.find((b) => h >= b.from && h < b.to);
  if (now) return { open: true, batch: now, until: now.to };
  const next = BATCHES.find((b) => b.from > h);
  if (next) return { open: false, next, from: next.from, tomorrow: false };
  return day === 6
    ? { open: false, next: null, from: SUNDAY.from, tomorrow: true }
    : { open: false, next: BATCHES[0], from: BATCHES[0].from, tomorrow: true };
}

/** null until mounted, so the prerendered page never shows a stale time. */
export function useGymTime() {
  const [now, set] = useState<GymTime | null>(null);
  useEffect(() => {
    const tick = () => set(istNow());
    tick();
    const id = setInterval(tick, 20_000);
    return () => clearInterval(id);
  }, []);
  return now;
}
