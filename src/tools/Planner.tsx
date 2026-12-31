import { useMemo, useState } from 'react';
import { useLang, type Pair } from '../i18n/lang';
import { Choice } from '../ui/bits';
import { Icon } from '../ui/Icon';
import { openTool } from '../ui/open';
import { dayKey, useStored } from '../ui/store';
import { mmss, useRunner } from './clock';
import { exById, KITS } from './exercises';
import { buildPlan, minutesOf, type Days, type Level, type PlanGoal } from './plan';

const DAYS: Pair[] = [['Sun', 'ஞாயிறு'], ['Mon', 'திங்கள்'], ['Tue', 'செவ்வாய்'], ['Wed', 'புதன்'], ['Thu', 'வியாழன்'], ['Fri', 'வெள்ளி'], ['Sat', 'சனி']];
const RULE: Record<PlanGoal, Pair> = {
  gain: ['When you reach the top of the rep range in every set, add 2.5 kg next time.', 'எல்லா set-லயும் max rep வந்துட்டா, அடுத்த தடவை 2.5 kg ஏத்து.'],
  lose: ['Keep the rests honest. Short rest is what makes this one work.', 'Rest நேரத்தை ஏமாத்தாத. கம்மி rest தான் இதுல முக்கியம்.'],
  strong: ['Leave one good rep in the tank. Add 2.5 kg only when all five sets are clean.', 'ஒரு rep மிச்சம் வை. அஞ்சு set-உம் clean-ஆ வந்தா மட்டும் 2.5 kg ஏத்து.'],
  fit: ['Never miss two sessions in a row. That is the whole secret.', 'தொடர்ந்து ரெண்டு நாள் miss பண்ணாத. ரகசியமே அது தான்.'],
};

export default function Planner() {
  const { t } = useLang();
  const [cfg, setCfg] = useStored<{ days: Days; goal: PlanGoal; level: Level }>('plan', { days: 3, goal: 'gain', level: 'new' });
  const [visits, setVisits] = useStored<string[]>('visits', []);
  const [at, setAt] = useState(0);
  const [ticks, setTicks] = useState<Record<string, number> | null>(null);   // null = just reading
  const [open, setOpen] = useState<string | null>(null);
  const rest = useRunner();
  const up = (x: Partial<typeof cfg>) => { setCfg((p) => ({ ...p, ...x })); setAt(0); setTicks(null); rest.stop(); };

  const plan = useMemo(() => buildPlan(cfg.days, cfg.goal, cfg.level), [cfg]);
  const day = plan[Math.min(at, plan.length - 1)];
  const all = day.slots.reduce((a, s) => a + s.sets, 0);
  const done = ticks ? day.slots.reduce((a, s) => a + Math.min(ticks[s.ex] ?? 0, s.sets), 0) : 0;

  const tick = (ex: string, n: number, sets: number, secs: number) => {
    const cur = ticks?.[ex] ?? 0, next = n < cur ? n : n + 1;
    setTicks({ ...ticks, [ex]: next });
    if (next > cur && !(next === sets && done + 1 >= all)) rest.begin([{ kind: 'rest', secs, round: 1 }]);
    else rest.stop();
  };
  const finish = () => {
    const today = dayKey();
    if (!visits.includes(today)) setVisits([...visits, today]);
    setTicks(null);
    rest.stop();
    openTool('log');
  };

  const share = [
    t(`Brutal workout: ${t(day.name)}`, `Brutal workout: ${t(day.name)}`),
    ...day.slots.map((s) => `${exById.get(s.ex)!.name}: ${s.sets} × ${s.reps}`),
    ...(day.cardio ? [t(`Cardio: ${day.cardio} min`, `Cardio: ${day.cardio} நிமிஷம்`)] : []),
  ].join('\n');

  return (
    <div className="tool">
      <div className="tool-in">
        <Choice<Days> compact label={t('Days a week', 'வாரத்துக்கு எத்தனை நாள்')} value={cfg.days} onChange={(v) => up({ days: v })} options={[3, 4, 5, 6].map((d) => ({ id: d as Days, text: String(d) }))} />
        <Choice<PlanGoal> compact label={t('Goal', 'Goal')} value={cfg.goal} onChange={(v) => up({ goal: v })} options={[
          { id: 'gain', text: t('Build muscle', 'Muscle ஏத்த') }, { id: 'lose', text: t('Lose fat', 'Fat குறைக்க') }, { id: 'strong', text: t('Get strong', 'Strength ஏத்த') }, { id: 'fit', text: t('Stay fit', 'Fit-ஆ இருக்க') },
        ]} />
        <Choice<Level> compact label={t('Experience', 'அனுபவம்')} value={cfg.level} onChange={(v) => up({ level: v })} options={[
          { id: 'new', text: t('First months', 'புதுசு') }, { id: 'regular', text: t('6 months plus', '6 மாசத்துக்கு மேல') }, { id: 'hard', text: t('2 years plus', '2 வருஷத்துக்கு மேல') },
        ]} />
        <p className="rule">{t(RULE[cfg.goal])}</p>
        <p className="hint">{t('Built around the machines on the Brutal floor. A coach can adjust it for old injuries, so tell him.', 'Brutal floor-ல இருக்க machines வெச்சு போட்ட plan. பழைய அடி, வலி இருந்தா coach-கிட்ட சொல்லு, மாத்தி தருவார்.')}</p>
      </div>

      <div className="tool-out">
        <div className="week" role="group" aria-label={t('Training days', 'Training நாள்')}>
          {plan.map((d, i) => <button key={d.id} type="button" aria-pressed={i === at} onClick={() => { setAt(i); setTicks(null); rest.stop(); }}>{t(DAYS[d.day])}</button>)}
        </div>
        <div className="day-top">
          <h3>{t(day.name)}</h3>
          <p>{t(`About ${minutesOf(day)} minutes. Start with 5 easy minutes on the treadmill or bike.`, `சுமார் ${minutesOf(day)} நிமிஷம். முதல்ல 5 நிமிஷம் treadmill இல்லனா bike.`)}</p>
        </div>
        {ticks && <div className="session" role="progressbar" aria-valuemin={0} aria-valuemax={all} aria-valuenow={done} aria-label={t('Sets done', 'முடிச்ச sets')}><i style={{ width: `${(done / all) * 100}%` }} /></div>}
        <ol className="lifts">
          {day.slots.map((s) => {
            const e = exById.get(s.ex)!, n = ticks?.[s.ex] ?? 0;
            return (
              <li key={s.ex} data-done={(ticks && n >= s.sets) || undefined}>
                <button type="button" className="lift-name" aria-expanded={open === s.ex} onClick={() => setOpen(open === s.ex ? null : s.ex)}>
                  <b>{e.name}</b><small>{t(KITS[e.kit])}</small>
                </button>
                {ticks
                  ? <span className="ticks">{Array.from({ length: s.sets }, (_, i) => <button key={i} type="button" aria-pressed={i < n} aria-label={t(`Set ${i + 1} of ${e.name}`, `${e.name} set ${i + 1}`)} onClick={() => tick(s.ex, i, s.sets, s.rest)}>{i < n ? <Icon name="check" size={16} /> : i + 1}</button>)}</span>
                  : <span className="lift-sets"><b>{s.sets} × {s.reps}</b><small>{t(`rest ${s.rest} s`, `rest ${s.rest} s`)}</small></span>}
                {open === s.ex && <p className="cue">{t(e.cue)}</p>}
              </li>
            );
          })}
          {day.cardio > 0 && <li className="lift-cardio"><span className="lift-name"><b>{t('Cardio to finish', 'கடைசியா cardio')}</b><small>{t('Treadmill or bike, able to talk but not sing', 'Treadmill / bike, பேச முடியும், பாட முடியாது')}</small></span><span className="lift-sets"><b>{day.cardio} min</b></span></li>}
        </ol>
        {ticks && rest.state !== 'idle' && (
          <div className="rest-bar" data-done={rest.state === 'done' || undefined}>
            <span>{rest.state === 'done' ? t('Next set. Go.', 'அடுத்த set. போ.') : t('Rest', 'Rest')}</span><b>{mmss(rest.left)}</b>
            {rest.state !== 'done' && <button type="button" onClick={() => rest.add(15)}>+15 s</button>}
            <button type="button" onClick={rest.stop}>{rest.state === 'done' ? 'OK' : t('Skip', 'Skip')}</button>
          </div>
        )}
        <div className="row">
          {!ticks && <button type="button" className="btn btn-main" onClick={() => setTicks({})}><Icon name="play" size={18} /><span>{t('Start this workout', 'இதை ஆரம்பி')}</span></button>}
          {ticks && <button type="button" className="btn btn-main" disabled={!done} onClick={finish}><Icon name="check" size={18} /><span>{done >= all ? t('Finish and check in', 'முடி, check-in பண்ணு') : t('Finish early', 'இப்போவே முடி')}</span></button>}
          <a className="btn btn-ghost" href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener"><Icon name="whatsapp" size={18} /><span>{t('Share', 'Share')}</span></a>
        </div>
      </div>
    </div>
  );
}
