import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useLang } from '../i18n/lang';
import { fromKey } from '../ui/store';
import { fix } from './calc';
import { useWidth } from './parts';

export interface Weigh { d: string; kg: number }

const H = 220, L = 38, R = 58, T = 16, B = 28;

export function WeightChart({ data, target }: { data: Weigh[]; target?: number }) {
  const { t, lang } = useLang();
  const [ref, w] = useWidth<HTMLDivElement>(560);
  const [at, setAt] = useState<number | null>(null);
  const loc = lang === 'ta' ? 'ta-IN' : 'en-IN';
  const day = (k: string) => fromKey(k).toLocaleDateString(loc, { day: 'numeric', month: 'short' });

  const kgs = data.map((d) => d.kg);
  const near = target !== undefined && Math.abs(target - kgs[kgs.length - 1]) <= 15 ? target : undefined;
  const all = near === undefined ? kgs : [...kgs, near];
  let lo = Math.min(...all), hi = Math.max(...all);
  const gap = [1, 2, 5, 10, 20, 50].find((s) => (hi - lo + 1) / s <= 4) ?? 50;
  lo = Math.floor((lo - 0.3) / gap) * gap;
  hi = Math.ceil((hi + 0.3) / gap) * gap;
  const ticks = Array.from({ length: Math.round((hi - lo) / gap) + 1 }, (_, i) => lo + i * gap);

  const x0 = fromKey(data[0].d).getTime(), x1 = fromKey(data[data.length - 1].d).getTime();
  const X = (k: string) => L + (x1 === x0 ? 0.5 : (fromKey(k).getTime() - x0) / (x1 - x0)) * (w - L - R);
  const Y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const pts = data.map((d) => [X(d.d), Y(d.kg)] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const last = pts[pts.length - 1], hot = at === null ? null : pts[at];

  const move = (e: PointerEvent) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    let best = 0;
    pts.forEach(([x], i) => { if (Math.abs(x - px) < Math.abs(pts[best][0] - px)) best = i; });
    setAt(best);
  };
  const key = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    setAt(Math.max(0, Math.min(data.length - 1, (at ?? (d > 0 ? -1 : data.length)) + d)));
  };

  return (
    <figure className="wchart" ref={ref}>
      <svg width={w} height={H} role="img" tabIndex={0} aria-label={t(`Body weight from ${kgs[0]} to ${kgs[kgs.length - 1]} kg over ${data.length} weigh-ins`, `உடல் எடை ${kgs[0]} kg-ல இருந்து ${kgs[kgs.length - 1]} kg`)}
        onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onKeyDown={key} onBlur={() => setAt(null)}>
        {ticks.map((v) => <g key={v}><line className="wc-grid" x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} /><text className="wc-axis" x={L - 8} y={Y(v) + 4} textAnchor="end">{v}</text></g>)}
        <text className="wc-axis" x={pts[0][0]} y={H - 8} textAnchor={x1 === x0 ? 'middle' : 'start'}>{day(data[0].d)}</text>
        {x1 !== x0 && <text className="wc-axis" x={last[0]} y={H - 8} textAnchor="end">{day(data[data.length - 1].d)}</text>}
        {near !== undefined && <><line className="wc-goal" x1={L} x2={w - R} y1={Y(near)} y2={Y(near)} /><text className="wc-axis" x={w - R + 8} y={Y(near) + 4}>{t('Target', 'Target')}</text></>}
        {pts.length > 1 && <><path className="wc-area" d={`${line}L${last[0]} ${H - B}L${pts[0][0]} ${H - B}Z`} /><path className="wc-line" d={line} /></>}
        {hot && <line className="wc-hair" x1={hot[0]} x2={hot[0]} y1={T} y2={H - B} />}
        <circle className="wc-dot" cx={(hot ?? last)[0]} cy={(hot ?? last)[1]} r="5" />
        {!hot && <text className="wc-end" x={last[0] + 10} y={last[1] + (near !== undefined && Math.abs(Y(near) - last[1]) < 14 ? -8 : 5)}>{fix(kgs[kgs.length - 1])}</text>}
      </svg>
      {hot && at !== null && <p className="wc-tip" style={{ left: Math.max(46, Math.min(w - 46, hot[0])), top: hot[1] }}><b>{data[at].kg} kg</b><span>{day(data[at].d)}</span></p>}
      <details><summary>{t('See as a list', 'List-ஆ பாரு')}</summary><table><tbody>{[...data].reverse().map((d) => <tr key={d.d}><td>{day(d.d)}</td><td>{d.kg} kg</td></tr>)}</tbody></table></details>
    </figure>
  );
}
