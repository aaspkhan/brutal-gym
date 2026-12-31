import { useEffect, useMemo, useRef, useState } from 'react';
import { useLang, type Pair } from '../i18n/lang';
import { Choice, Dial } from '../ui/bits';
import { Icon } from '../ui/Icon';
import { sound } from '../ui/sound';
import { dayKey, useStored } from '../ui/store';
import { fix, LIFT_RANKS, liftRank, loadBar, oneRepMax, PLATES, round, weightFor, type Lift } from './calc';
import type { Barbell } from '../three/barbell';
import { useProfile } from './profile';
import type { Pr } from './Log';

const LIFTS: { id: Lift; name: Pair }[] = [
  { id: 'squat', name: ['Squat', 'Squat'] }, { id: 'bench', name: ['Bench', 'Bench'] },
  { id: 'deadlift', name: ['Deadlift', 'Deadlift'] }, { id: 'press', name: ['Overhead press', 'Overhead press'] },
];
export const RANKS: Pair[] = [['Pup', 'Pup'], ['Scout', 'Scout'], ['Hunter', 'Hunter'], ['Beta', 'Beta'], ['Alpha', 'Alpha']];

export default function LoadTheBar() {
  const { t } = useLang();
  const [me] = useProfile();
  const [set, setSet] = useStored<{ total: number; bar: number; off: number[]; lift: Lift; kg: number; reps: number }>('bar', { total: 70, bar: 20, off: [], lift: 'squat', kg: 60, reps: 5 });
  const [prs, setPrs] = useStored<Pr[]>('prs', []);
  const [saved, setSaved] = useState(false);
  const up = (x: Partial<typeof set>) => { setSaved(false); setSet((p) => ({ ...p, ...x })); };

  const allowed = PLATES.filter((p) => !set.off.includes(p));
  const load = useMemo(() => loadBar(set.total, set.bar, PLATES.filter((p) => !set.off.includes(p))), [set.total, set.bar, set.off]);
  const groups = [...new Set(load.side)].map((p) => [p, load.side.filter((x) => x === p).length] as const);
  const max = oneRepMax(set.kg, set.reps);
  const rank = liftRank(set.lift, me.sex, max, me.kg);
  const nextAt = LIFT_RANKS[set.lift][me.sex][rank];

  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<Barbell | null>(null);
  const side = useRef(load.side);
  side.current = load.side;
  const [flat, setFlat] = useState(false);
  useEffect(() => {
    let dead = false;
    import('../three/barbell').then(async ({ Barbell }) => {
      await document.fonts.load('900 84px Saira').catch(() => {});
      if (dead) return;
      view.current = new Barbell(canvas.current!, matchMedia('(prefers-reduced-motion: reduce)').matches, () => sound.play('clank', 0.35));
      view.current.set(side.current);
    }).catch(() => { if (!dead) setFlat(true); });
    return () => { dead = true; view.current?.dispose(); view.current = null; };
  }, []);
  const key = load.side.join();
  useEffect(() => { view.current?.set(side.current); }, [key]);

  const liftName = t(LIFTS.find((l) => l.id === set.lift)!.name);
  return (
    <div className="tool tool-bar">
      <div className="bar3d" onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); view.current?.pointer(((e.clientX - b.left) / b.width) * 2 - 1); }}>
        {!flat && <canvas ref={canvas} aria-hidden="true" />}
        <p className="bar3d-sum"><b>{fix(load.made, 2)}</b> kg</p>
      </div>
      <div className="tool-in">
        <Dial label={t('Weight on the bar', 'மொத்த weight')} unit="kg" value={set.total} min={10} max={300} step={2.5} onChange={(v) => up({ total: v })} />
        <Choice<number> compact label={t('Bar', 'Bar')} value={set.bar} onChange={(v) => up({ bar: v })} options={[{ id: 20, text: '20 kg' }, { id: 15, text: '15 kg' }, { id: 10, text: '10 kg' }]} />
        <fieldset className="choice choice-s">
          <legend>{t('Plates you have', 'இருக்க plates')}</legend>
          <div className="choice-row">
            {PLATES.map((p) => (
              <label key={p} className="chip" data-on={allowed.includes(p) || undefined}>
                <input type="checkbox" checked={allowed.includes(p)} onChange={() => up({ off: set.off.includes(p) ? set.off.filter((x) => x !== p) : [...set.off, p] })} /><span>{p}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="each" aria-live="polite">
          <p>{t('On each side', 'ஒவ்வொரு பக்கமும்')}</p>
          {groups.length ? <ul>{groups.map(([p, n]) => <li key={p} data-kg={p}><b>{p}</b>{n > 1 && <small>× {n}</small>}</li>)}</ul> : <b>{t('Just the bar', 'வெறும் bar மட்டும்')}</b>}
          {load.short > 0 && <p className="hint">{t(`${load.short} kg cannot be made with these plates, so we stopped just below.`, `இந்த plates வெச்சு ${load.short} kg வராது, அதுக்கு கீழ நிறுத்தியாச்சு.`)}</p>}
        </div>
      </div>

      <div className="tool-out">
        <h3 className="tool-h">{t('What is your one-rep max?', 'உன் one-rep max எவ்ளோ?')}</h3>
        <Choice<Lift> compact label={t('Lift', 'Lift')} value={set.lift} onChange={(v) => up({ lift: v })} options={LIFTS.map((l) => ({ id: l.id, text: t(l.name) }))} />
        <Dial label={t('You lifted', 'நீ தூக்குனது')} unit="kg" value={set.kg} min={10} max={300} step={2.5} onChange={(v) => up({ kg: v })} />
        <Dial label={t('For how many reps', 'எத்தனை rep')} unit="reps" value={set.reps} min={1} max={12} onChange={(v) => up({ reps: v })} />
        <div className="big">
          <p>{t(`Estimated ${liftName} max`, `${liftName} max (estimate)`)}</p>
          <b>{fix(round(max, 0.5))}</b><span>kg</span>
        </div>
        <p className="same">
          {t(`Pack rank: `, `Pack rank: `)}<b>{t(RANKS[rank])}</b>.{' '}
          {nextAt
            ? t(`${t(RANKS[rank + 1])} starts at ${Math.ceil(nextAt * me.kg)} kg for your bodyweight (${me.kg} kg).`, `உன் எடைக்கு (${me.kg} kg) ${Math.ceil(nextAt * me.kg)} kg தூக்குனா ${t(RANKS[rank + 1])}.`)
            : t('Top of the pack.', 'Pack-ல நீ தான் top.')}
        </p>
        <table className="reps">
          <caption>{t('Weight to use for each rep count', 'எத்தனை rep-க்கு எவ்ளோ weight')}</caption>
          <tbody>
            {[[1, 3, 5], [8, 10, 12]].map((row) => (
              <tr key={row[0]}>{row.map((n) => {
                const w = round(weightFor(max, n), 2.5);
                return <td key={n}><button type="button" onClick={() => up({ total: Math.max(set.bar, w) })}><small>{n} {n === 1 ? 'rep' : 'reps'}</small><b>{fix(w, 1)}</b></button></td>;
              })}</tr>
            ))}
          </tbody>
        </table>
        <p className="hint">{t('Tap a weight to load it on the bar. This is an estimate, so use a spotter for a real max.', 'Weight-அ tap பண்ணா bar-ல load ஆகும். இது estimate தான், நிஜ max-க்கு ஒருத்தர் பக்கத்துல இருக்கணும்.')}</p>
        <button type="button" className="btn btn-ghost" disabled={saved} onClick={() => {
          setPrs([...prs, { d: dayKey(), lift: set.lift, kg: set.kg, reps: set.reps }]);
          setSaved(true);
        }}><Icon name={saved ? 'check' : 'plus'} size={18} /><span>{saved ? t('Saved in My log', 'என் log-ல save ஆச்சு') : t('Save this lift', 'இதை save பண்ணு')}</span></button>
      </div>
    </div>
  );
}
