import { useMemo, useState } from 'react';
import { useLang } from '../i18n/lang';
import { cx, Dial } from '../ui/bits';
import { Icon } from '../ui/Icon';
import { sound } from '../ui/sound';
import { dayKey, fromKey, useStored } from '../ui/store';
import { fix, oneRepMax, PACK_RANKS, packRank, round, weekStreak, type Lift } from './calc';
import { RANKS } from './LoadTheBar';
import { Stat } from './parts';
import { useProfile } from './profile';
import { WeightChart, type Weigh } from './WeightChart';

export interface Pr { d: string; lift: Lift; kg: number; reps: number }
const NAMES: Record<Lift, string> = { squat: 'Squat', bench: 'Bench', deadlift: 'Deadlift', press: 'Overhead press' };

export default function Log() {
  const { t, lang } = useLang();
  const loc = lang === 'ta' ? 'ta-IN' : 'en-IN';
  const [me, setMe] = useProfile();
  const [visits, setVisits] = useStored<string[]>('visits', []);
  const [weights, setWeights] = useStored<Weigh[]>('weights', []);
  const [prs, setPrs] = useStored<Pr[]>('prs', []);
  const [back, setBack] = useState(0);
  const today = dayKey(), here = visits.includes(today);
  const flip = (k: string) => {
    if (!visits.includes(k)) sound.play('pulse', 0.7);
    setVisits(visits.includes(k) ? visits.filter((x) => x !== k) : [...visits, k].sort());
  };

  const now = new Date(), month = new Date(now.getFullYear(), now.getMonth() - back, 1);
  const lead = (month.getDay() + 6) % 7, len = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: len }, (_, i) => dayKey(new Date(month.getFullYear(), month.getMonth(), i + 1)))];
  const week = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, i + 1).toLocaleDateString(loc, { weekday: 'narrow' }));

  const n = visits.length, rank = packRank(n), next = PACK_RANKS[rank + 1];
  const streak = useMemo(() => weekStreak(visits), [visits]);
  const inMonth = visits.filter((v) => v.startsWith(dayKey(month).slice(0, 7))).length;

  const best = useMemo(() => {
    const m = new Map<Lift, Pr>();
    for (const p of prs) { const b = m.get(p.lift); if (!b || oneRepMax(p.kg, p.reps) > oneRepMax(b.kg, b.reps)) m.set(p.lift, p); }
    return [...m.values()];
  }, [prs]);
  const weigh = () => setWeights([...weights.filter((w) => w.d !== today), { d: today, kg: me.kg }].sort((a, b) => a.d.localeCompare(b.d)));
  const day = (k: string) => fromKey(k).toLocaleDateString(loc, { day: 'numeric', month: 'short' });

  return (
    <div className="tool tool-log">
      <div className="tool-in">
        <button type="button" className={cx('checkin', here && 'on')} aria-pressed={here} onClick={() => flip(today)}>
          <img src="/img/wolf-mark.webp" width={88} height={88} alt="" />
          <span><b>{here ? t('You showed up', 'வந்துட்ட') : t('I trained today', 'இன்னைக்கு வந்தேன்')}</b><small>{here ? t('Marked for today', 'இன்னைக்கு mark ஆச்சு') : t('Tap to check in', 'Tap பண்ணி check-in பண்ணு')}</small></span>
        </button>
        <div className="stats">
          <Stat label={t('Check-ins', 'Check-ins')} value={n} />
          <Stat label={t('This month', 'இந்த மாசம்')} value={visits.filter((v) => v.startsWith(today.slice(0, 7))).length} />
          <Stat label={t('Week streak', 'வார streak')} value={streak} note={t('3 days a week', 'வாரம் 3 நாள்')} />
        </div>
        <div className="ranks">
          <ol>{RANKS.map((r, i) => <li key={r[0]} data-on={i <= rank || undefined} data-now={i === rank || undefined}><img src="/img/wolf-mark.webp" width={48} height={48} alt="" loading="lazy" /><b>{t(r)}</b><small>{PACK_RANKS[i]}</small></li>)}</ol>
          <p className="hint">{next ? t(`${next - n} more check-in${next - n > 1 ? 's' : ''} to become ${RANKS[rank + 1][0]}.`, `இன்னும் ${next - n} நாள் வந்தா ${RANKS[rank + 1][1]}.`) : t('Alpha. The pack follows you now.', 'Alpha. Pack உன் பின்னாடி வருது.')}</p>
        </div>
        <div className="cal">
          <div className="cal-top">
            <button type="button" className="icon-btn" aria-label={t('Previous month', 'போன மாசம்')} onClick={() => setBack(back + 1)}><Icon name="left" /></button>
            <p><b>{month.toLocaleDateString(loc, { month: 'long', year: 'numeric' })}</b> <small>{t(`${inMonth} days`, `${inMonth} நாள்`)}</small></p>
            <button type="button" className="icon-btn" aria-label={t('Next month', 'அடுத்த மாசம்')} disabled={!back} onClick={() => setBack(back - 1)}><Icon name="right" /></button>
          </div>
          <div className="cal-grid">
            {week.map((w, i) => <i key={i} aria-hidden="true">{w}</i>)}
            {cells.map((k, i) => k === null ? <span key={i} /> : (
              <button key={k} type="button" disabled={k > today} aria-pressed={visits.includes(k)} data-today={k === today || undefined}
                aria-label={fromKey(k).toLocaleDateString(loc, { day: 'numeric', month: 'long' })} onClick={() => flip(k)}>{Number(k.slice(8))}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="tool-out">
        <div className="block">
          <h3>{t('Body weight', 'உடல் எடை')} {weights.length > 1 && <b>{fix(weights[weights.length - 1].kg - weights[0].kg) > 0 ? '+' : ''}{fix(weights[weights.length - 1].kg - weights[0].kg)} kg</b>}</h3>
          {weights.length > 0
            ? <WeightChart data={weights} target={me.goal === 'keep' ? undefined : me.target} />
            : <p className="empty">{t('Weigh in once a week, same day, before breakfast. Your line starts with the first number.', 'வாரம் ஒரு தடவை, ஒரே நாள், காலையில சாப்பிடறதுக்கு முன்னாடி எடை பாரு. முதல் நம்பர் போட்டா line ஆரம்பிக்கும்.')}</p>}
          <Dial label={t('Today', 'இன்னைக்கு')} unit="kg" value={me.kg} min={35} max={180} step={0.1} onChange={(v) => setMe((p) => ({ ...p, kg: v }))} />
          <div className="row">
            <button type="button" className="btn btn-main btn-s" onClick={weigh}><Icon name="plus" size={18} /><span>{t('Save my weight', 'எடை save பண்ணு')}</span></button>
            {weights.length > 0 && <button type="button" className="btn btn-ghost btn-s" onClick={() => setWeights(weights.slice(0, -1))}><span>{t('Undo last', 'கடைசியை அழி')}</span></button>}
          </div>
        </div>

        <div className="block">
          <h3>{t('Best lifts', 'Best lifts')}</h3>
          {best.length ? (
            <ul className="prs">{best.map((p) => (
              <li key={p.lift}><span><b>{NAMES[p.lift]}</b><small>{day(p.d)}</small></span><span><b>{p.kg} kg × {p.reps}</b><small>{t(`max ${fix(round(oneRepMax(p.kg, p.reps), 0.5))} kg`, `max ${fix(round(oneRepMax(p.kg, p.reps), 0.5))} kg`)}</small></span>
                <button type="button" className="icon-btn" aria-label={t(`Delete ${NAMES[p.lift]} records`, `${NAMES[p.lift]} record அழி`)} onClick={() => setPrs(prs.filter((x) => x.lift !== p.lift))}><Icon name="trash" size={17} /></button></li>
            ))}</ul>
          ) : <p className="empty">{t('Save a lift in “Load the bar” and it shows up here.', '“Bar-ல weight” tool-ல ஒரு lift save பண்ணா இங்க வரும்.')}</p>}
        </div>
        <p className="hint">{t('Everything here is saved on this phone only. Clearing browser data clears it too.', 'இது எல்லாம் இந்த phone-ல மட்டும் தான் save ஆகும். Browser data அழிச்சா இதுவும் போயிடும்.')}</p>
      </div>
    </div>
  );
}
