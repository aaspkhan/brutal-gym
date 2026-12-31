/** All the gym maths. Pure functions, no UI, so they can be tested on their own. */

export type Sex = 'm' | 'f';
export type Goal = 'lose' | 'keep' | 'gain';

export const round = (n: number, step = 1) => Math.round(n / step) * step;
export const fix = (n: number, d = 1) => Number(n.toFixed(d));

/* ------------------------------------------------------------------ body */

export const bmi = (kg: number, cm: number) => kg / (cm / 100) ** 2;

/** Cut-offs for Indian adults: 18.5 / 23 / 25 (lower than the western 25 / 30). */
export const BMI_CUTS = [18.5, 23, 25] as const;
export type BmiBand = 0 | 1 | 2 | 3;
export const bmiBand = (v: number): BmiBand => (v < 18.5 ? 0 : v < 23 ? 1 : v < 25 ? 2 : 3);

export const healthyRange = (cm: number): [number, number] => {
  const m2 = (cm / 100) ** 2;
  return [18.5 * m2, 22.9 * m2];
};

/** Resting burn, Mifflin-St Jeor. */
export const bmr = (sex: Sex, kg: number, cm: number, age: number) =>
  10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : -161);

export const ACTIVITY = [1.2, 1.375, 1.55, 1.725, 1.9] as const;

export interface BodyInput { sex: Sex; age: number; cm: number; kg: number; activity: number; goal: Goal }

export interface BodyPlan {
  bmi: number; band: BmiBand; healthy: [number, number];
  bmr: number; burn: number; target: number; floored: boolean;
  protein: number; fat: number; carbs: number;
  water: number; monthly: number; hrMax: number; zones: [number, number][];
}

export function bodyPlan(b: BodyInput): BodyPlan {
  const v = bmi(b.kg, b.cm);
  const rest = bmr(b.sex, b.kg, b.cm, b.age);
  const burn = rest * ACTIVITY[b.activity];
  const floor = b.sex === 'm' ? 1500 : 1200;
  const want = b.goal === 'lose' ? burn * 0.8 : b.goal === 'gain' ? burn * 1.1 : burn;
  const target = round(Math.max(want, b.goal === 'lose' ? Math.min(floor, burn) : 0), 10);

  // Protein follows lean needs: for a heavier body, count only part of the extra weight.
  const at23 = 23 * (b.cm / 100) ** 2;
  const ref = v >= 27 ? at23 + (b.kg - at23) * 0.25 : b.kg;
  const protein = ref * (b.goal === 'lose' ? 2.0 : b.goal === 'gain' ? 1.8 : 1.6);
  const fat = Math.max((target * 0.25) / 9, ref * 0.6);
  const carbs = Math.max((target - protein * 4 - fat * 9) / 4, 0);

  const hrMax = 208 - 0.7 * b.age;
  return {
    bmi: v, band: bmiBand(v), healthy: healthyRange(b.cm),
    bmr: rest, burn, target, floored: b.goal === 'lose' && want < target - 5,
    protein, fat, carbs,
    water: (b.kg * 35 + 500) / 1000,
    monthly: ((target - burn) * 30) / 7700,
    hrMax,
    zones: [0.5, 0.6, 0.7, 0.8, 0.9].map((z) => [round(hrMax * z), round(hrMax * (z + 0.1))] as [number, number]),
  };
}

/** Weeks to reach a target weight at a steady daily calorie gap. null = wrong direction. */
export function weeksTo(kg: number, targetKg: number, dailyGap: number) {
  const need = targetKg - kg;
  if (Math.abs(need) < 0.05) return 0;
  if (!dailyGap || Math.sign(need) !== Math.sign(dailyGap)) return null;
  return (need * 7700) / dailyGap / 7;
}

/** US Navy tape method, centimetres. Returns NaN when the measurements cannot be right. */
export function bodyFat(sex: Sex, cm: number, neck: number, waist: number, hip = 0) {
  const girth = sex === 'm' ? waist - neck : waist + hip - neck;
  if (girth <= 0 || cm <= 0) return NaN;
  const d = sex === 'm'
    ? 1.0324 - 0.19077 * Math.log10(girth) + 0.15456 * Math.log10(cm)
    : 1.29579 - 0.35004 * Math.log10(girth) + 0.221 * Math.log10(cm);
  return 495 / d - 450;
}

/** Upper edge of each band: essential, athlete, fit, average, high. */
export const FAT_CUTS: Record<Sex, readonly number[]> = { m: [6, 14, 18, 25], f: [14, 21, 25, 32] };
export const fatBand = (sex: Sex, pct: number) => {
  const i = FAT_CUTS[sex].findIndex((c) => pct < c);
  return i < 0 ? 4 : i;
};
/** Waist at or above this raises health risk for Indian adults. */
export const WAIST_LIMIT: Record<Sex, number> = { m: 90, f: 80 };

/* ----------------------------------------------------------------- lifting */

/** Estimated one-rep max, Epley. */
export const oneRepMax = (kg: number, reps: number) => (reps <= 1 ? kg : kg * (1 + reps / 30));
/** Weight you should manage for `reps`, from a one-rep max. */
export const weightFor = (max: number, reps: number) => (reps <= 1 ? max : max / (1 + reps / 30));

export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25] as const;

export function loadBar(total: number, bar: number, allowed: readonly number[] = PLATES) {
  let left = Math.max(0, (total - bar) / 2);
  const side: number[] = [];
  for (const p of allowed) while (left >= p - 1e-6) { side.push(p); left -= p; }
  const made = bar + 2 * side.reduce((a, b) => a + b, 0);
  return { side, made, short: fix(total - made, 2) };
}

export type Lift = 'squat' | 'bench' | 'deadlift' | 'press';
/** Bodyweight multiples where each rank starts. A general guide, not a competition table. */
export const LIFT_RANKS: Record<Lift, Record<Sex, readonly number[]>> = {
  squat: { m: [0.75, 1.25, 1.5, 2.25], f: [0.5, 0.75, 1.25, 1.5] },
  bench: { m: [0.5, 0.75, 1.25, 1.75], f: [0.25, 0.5, 0.75, 1.0] },
  deadlift: { m: [1.0, 1.5, 2.0, 2.5], f: [0.5, 1.0, 1.25, 1.75] },
  press: { m: [0.35, 0.55, 0.8, 1.1], f: [0.2, 0.35, 0.5, 0.75] },
};
export const liftRank = (lift: Lift, sex: Sex, max: number, kg: number) => {
  const r = max / kg, cuts = LIFT_RANKS[lift][sex];
  const i = cuts.findIndex((c) => r < c);
  return i < 0 ? 4 : i;
};

/* ---------------------------------------------------------------- the pack */

/** Check-ins needed for each rank. */
export const PACK_RANKS = [0, 5, 15, 40, 100] as const;
export const packRank = (visits: number) => PACK_RANKS.reduce<number>((r, need, i) => (visits >= need ? i : r), 0);

/**
 * Weeks in a row with at least `perWeek` visits, counting back from this week.
 * The current week cannot break the streak before it is over.
 */
export function weekStreak(days: Iterable<string>, perWeek = 3, today = new Date()) {
  const monday = (d: Date) => {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
  };
  const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const count = new Map<string, number>();
  for (const k of new Set(days)) {
    const [y, m, dd] = k.split('-').map(Number);
    const w = key(monday(new Date(y, m - 1, dd)));
    count.set(w, (count.get(w) ?? 0) + 1);
  }
  let streak = 0;
  const w = monday(today);
  if ((count.get(key(w)) ?? 0) >= perWeek) streak++;
  for (;;) {
    w.setDate(w.getDate() - 7);
    if ((count.get(key(w)) ?? 0) < perWeek) return streak;
    streak++;
  }
}
