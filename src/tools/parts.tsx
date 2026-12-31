import { useEffect, useRef, useState, type ReactNode } from 'react';

/** A band meter: quiet track, the visitor's band lit, a pin on the exact value. */
export function BandMeter({ value, min, max, cuts, names, good, label }: {
  value: number; min: number; max: number; cuts: readonly number[]; names: string[]; good: number; label: string;
}) {
  const edges = [min, ...cuts, max];
  const pos = Math.max(0, Math.min(1, (value - min) / (max - min))) * 100;
  const band = cuts.findIndex((c) => value < c);
  const on = band < 0 ? cuts.length : band;
  return (
    <div className="band" role="img" aria-label={label}>
      <div className="band-track">
        {names.map((n, i) => <i key={n} style={{ flexGrow: edges[i + 1] - edges[i] }} data-on={i === on || undefined} data-good={i === good || undefined} />)}
        <b className="band-pin" style={{ left: `${pos}%` }} />
      </div>
      <div className="band-names" aria-hidden="true">
        {names.map((n, i) => <span key={n} style={{ flexGrow: edges[i + 1] - edges[i] }} data-on={i === on || undefined}>{n}</span>)}
      </div>
      <div className="band-cuts" aria-hidden="true">
        {cuts.map((c) => <span key={c} style={{ left: `${((c - min) / (max - min)) * 100}%` }}>{c}</span>)}
      </div>
    </div>
  );
}

export interface Macro { id: 'p' | 'c' | 'f'; name: string; g: number; kcal: number }

/** Share of calories from protein, carbs and fat. */
export function MacroBar({ parts, unit = 'g' }: { parts: Macro[]; unit?: string }) {
  const sum = parts.reduce((a, b) => a + b.kcal, 0) || 1;
  const [hot, setHot] = useState<string | null>(null);
  return (
    <div className="macro">
      <div className="macro-bar">
        {parts.filter((p) => p.kcal > 0).map((p) => {
          const share = Math.round((p.kcal / sum) * 100);
          return (
            <i key={p.id} className={`m-${p.id}`} style={{ flexGrow: p.kcal }} tabIndex={0} role="img" aria-label={`${p.name}: ${Math.round(p.g)} ${unit}, ${share}%`}
              data-hot={hot === p.id || undefined} onPointerEnter={() => setHot(p.id)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(p.id)} onBlur={() => setHot(null)}>
              {share >= 14 ? `${share}%` : ''}
            </i>
          );
        })}
      </div>
      <dl className="macro-key">
        {parts.map((p) => (
          <div key={p.id} data-hot={hot === p.id || undefined}>
            <dt><i className={`m-${p.id}`} />{p.name}</dt>
            <dd>{Math.round(p.g)}<small> {unit}</small></dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** How far a total is towards its goal. */
export function Fill({ label, value, goal, unit, over }: { label: string; value: number; goal: number; unit: string; over?: string }) {
  const p = goal ? value / goal : 0, high = p > 1.05 && !!over;
  return (
    <div className="fill" data-over={high || undefined}>
      <p><span>{label}</span><b>{Math.round(value).toLocaleString('en-IN')}</b><small> / {Math.round(goal).toLocaleString('en-IN')} {unit}</small></p>
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={Math.round(goal)} aria-valuenow={Math.round(value)}><i style={{ width: `${Math.min(100, p * 100)}%` }} /></div>
      {high && <p className="hint">{over}</p>}
    </div>
  );
}

export function Stat({ label, value, unit, note }: { label: string; value: ReactNode; unit?: string; note?: string }) {
  return <div className="stat"><p>{label}</p><b>{value}{unit && <small> {unit}</small>}</b>{note && <span>{note}</span>}</div>;
}

/** Live width of an element, for drawing SVG at 1:1 so text stays crisp. */
export function useWidth<T extends HTMLElement>(initial = 600) {
  const ref = useRef<T>(null);
  const [w, set] = useState(initial);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => set(Math.round(e.contentRect.width)));
    ro.observe(ref.current!);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}
