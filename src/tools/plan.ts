import type { Pair } from '../i18n/lang';

export type PlanGoal = 'gain' | 'lose' | 'strong' | 'fit';
export type Level = 'new' | 'regular' | 'hard';
export type Days = 3 | 4 | 5 | 6;

export interface Slot { ex: string; sets: number; reps: string; rest: number }
export interface PlanDay { id: string; name: Pair; day: number; slots: Slot[]; cardio: number }

/** Each slot is [beginner exercise, regular exercise]; `!` marks the big lifts of the day. */
type Tpl = { name: Pair; slots: string[] };
const T: Record<string, Tpl> = {
  A: { name: ['Full body A', 'Full body A'], slots: ['!legpress|squat', '!dbpress|bench', '!pulldown', 'lateral', 'legcurl', 'plank'] },
  B: { name: ['Full body B', 'Full body B'], slots: ['!dbrdl|rdl', '!dbshoulder|ohp', '!row', 'pecdeck', 'curl', 'legraise'] },
  C: { name: ['Full body C', 'Full body C'], slots: ['!goblet|legpress', '!smithincline', '!chestrow', 'reardeck', 'pushdown', 'farmer'] },
  U1: { name: ['Upper body, heavy', 'Upper body, heavy'], slots: ['!dbpress|bench', '!row', '!dbshoulder|ohp', 'pulldown|pullup', 'curl', 'pushdown'] },
  L1: { name: ['Legs, squat day', 'Legs, squat day'], slots: ['!goblet|squat', '!dbrdl|rdl', 'legext', 'adductor', 'calfpress', 'plank'] },
  U2: { name: ['Upper body, volume', 'Upper body, volume'], slots: ['!smithincline', '!chestrow', 'pecdeck|cablefly', 'lateral', 'hammer', 'pushdown|ropeover'] },
  L2: { name: ['Legs, press day', 'Legs, press day'], slots: ['!legpress', 'legcurl', 'stepup|hipthrust', 'abductor', 'calfraise', 'legraise|crunch'] },
  P: { name: ['Push: chest, shoulders, triceps', 'Push: chest, shoulders, triceps'], slots: ['!dbpress|bench', '!smithincline', 'dbshoulder', 'lateral', 'pushdown', 'benchdip|ropeover'] },
  Q: { name: ['Pull: back and biceps', 'Pull: back, biceps'], slots: ['!pulldown', '!row', 'chestrow', 'facepull', 'curl|cablecurl', 'hammer'] },
  R: { name: ['Legs and abs', 'Legs, abs'], slots: ['!legpress|squat', '!dbrdl|rdl', 'legext', 'legcurl', 'calfpress', 'legraise|crunch'] },
};

/** Which template on which weekday (1 = Monday). */
const WEEK: Record<Days, [string, number][]> = {
  3: [['A', 1], ['B', 3], ['C', 5]],
  4: [['U1', 1], ['L1', 2], ['U2', 4], ['L2', 5]],
  5: [['P', 1], ['Q', 2], ['R', 3], ['U2', 5], ['L2', 6]],
  6: [['P', 1], ['Q', 2], ['R', 3], ['P', 4], ['Q', 5], ['R', 6]],
};

/** [sets, reps, rest seconds] for big and small lifts, plus minutes of cardio at the end. */
const LOAD: Record<PlanGoal, { big: [number, string, number]; small: [number, string, number]; cardio: number }> = {
  gain: { big: [4, '8–10', 90], small: [3, '10–12', 60], cardio: 0 },
  lose: { big: [3, '12–15', 45], small: [3, '15', 30], cardio: 20 },
  strong: { big: [5, '5', 150], small: [3, '8', 75], cardio: 0 },
  fit: { big: [3, '10', 60], small: [2, '12', 45], cardio: 10 },
};
const HOLDS = new Set(['plank', 'sideplank', 'backext']);

export function buildPlan(days: Days, goal: PlanGoal, level: Level): PlanDay[] {
  const { big, small, cardio } = LOAD[goal];
  return WEEK[days].map(([tpl, day], i) => ({
    id: `${tpl}${i}`,
    name: T[tpl].name,
    day,
    cardio,
    slots: T[tpl].slots.map((raw) => {
      const heavy = raw.startsWith('!');
      const pick = raw.replace('!', '').split('|');
      const ex = level === 'new' ? pick[0] : pick[pick.length - 1];
      const [s, reps, rest] = heavy ? big : small;
      const sets = level === 'new' ? Math.max(2, s - 1) : level === 'hard' && heavy ? s + 1 : s;
      return { ex, sets: goal === 'strong' && level === 'hard' && heavy ? s : sets, reps: HOLDS.has(ex) ? '30–45 s' : ex === 'farmer' ? '30 steps' : reps, rest };
    }),
  }));
}

/** Rough length of a session in minutes, warm-up included. */
export const minutesOf = (d: PlanDay) =>
  Math.round((d.slots.reduce((t, s) => t + s.sets * (40 + s.rest), 0) / 60 + 6 + d.cardio) / 5) * 5;
