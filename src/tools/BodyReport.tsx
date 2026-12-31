import { useMemo } from 'react';
import { useLang } from '../i18n/lang';
import { Choice, Dial, WaLink } from '../ui/bits';
import { Icon } from '../ui/Icon';
import { openTool } from '../ui/open';
import { BMI_CUTS, bodyPlan, fix, weeksTo, type Goal, type Sex } from './calc';
import { BandMeter, MacroBar, Stat, type Macro } from './parts';
import { useProfile } from './profile';

export default function BodyReport() {
  const { t, lang } = useLang();
  const [me, setMe] = useProfile();
  const set = <K extends keyof typeof me>(k: K, v: (typeof me)[K]) => setMe((p) => ({ ...p, [k]: v }));
  const r = useMemo(() => bodyPlan(me), [me]);
  const kid = me.age < 18;

  const bands = [t('Under', 'கம்மி'), t('Healthy', 'Healthy'), t('Over', 'அதிகம்'), t('High', 'ரொம்ப அதிகம்')];
  const [lo, hi] = r.healthy;
  const num = (n: number) => Math.round(n).toLocaleString('en-IN');
  const macros: Macro[] = [
    { id: 'p', name: t('Protein', 'Protein'), g: r.protein, kcal: r.protein * 4 },
    { id: 'c', name: t('Carbs', 'Carbs'), g: r.carbs, kcal: r.carbs * 4 },
    { id: 'f', name: t('Fat', 'Fat'), g: r.fat, kcal: r.fat * 9 },
  ];

  const weeks = weeksTo(me.kg, me.target, r.target - r.burn);
  const when = weeks ? new Date(Date.now() + weeks * 7 * 864e5).toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', { month: 'long', year: 'numeric' }) : '';
  const forecast = me.goal === 'keep'
    ? t('Your goal is to stay where you are, so there is no countdown.', 'இதே weight-ல இருக்கறது தான் goal, அதனால countdown இல்ல.')
    : weeks === null
      ? t('That target points the other way. Change the goal or the target.', 'Target வேற பக்கம் இருக்கு. Goal இல்லனா target மாத்து.')
      : weeks < 0.5
        ? t('You are already there. Switch the goal to “stay”.', 'ஏற்கனவே அங்க இருக்க. Goal-அ “இப்படியே இருக்க” மாத்து.')
        : t(`About ${Math.round(weeks)} weeks at this pace, around ${when}.`, `இந்த வேகத்துல சுமார் ${Math.round(weeks)} வாரம், ${when} வாக்குல.`);

  const zones = [
    t('Warm-up', 'Warm-up'), t('Easy, long', 'Easy, ரொம்ப நேரம்'), t('Steady cardio', 'Steady cardio'), t('Hard', 'Hard'), t('All out', 'Full speed'),
  ];

  const report = [
    t('My Brutal body report', 'என் Brutal body report'),
    `${me.sex === 'm' ? t('Male', 'ஆண்') : t('Female', 'பெண்')}, ${me.age}, ${me.cm} cm, ${me.kg} kg`,
    `BMI ${fix(r.bmi)} (${bands[r.band]})`,
    ...(kid ? [] : [
      `${t('Goal', 'Goal')}: ${me.goal === 'lose' ? t('lose fat', 'fat குறைக்க') : me.goal === 'gain' ? t('gain muscle', 'muscle ஏத்த') : t('stay fit', 'fit-ஆ இருக்க')}, ${t('target', 'target')} ${me.target} kg`,
      `${t('Daily', 'ஒரு நாளைக்கு')}: ${r.target} kcal, protein ${Math.round(r.protein)} g, carbs ${Math.round(r.carbs)} g, fat ${Math.round(r.fat)} g`,
    ]),
    '', t('Can you check this and plan my training?', 'இதை பாத்து எனக்கு training plan சொல்லுங்க.'),
  ].join('\n');

  return (
    <div className="tool">
      <div className="tool-in">
        <Choice<Sex> compact label={t('You are', 'நீ')} value={me.sex} onChange={(v) => set('sex', v)} options={[{ id: 'm', text: t('Male', 'ஆண்') }, { id: 'f', text: t('Female', 'பெண்') }]} />
        <Dial label={t('Age', 'வயசு')} unit={t('yrs', 'வயசு')} value={me.age} min={14} max={80} onChange={(v) => set('age', v)} />
        <Dial label={t('Height', 'உயரம்')} unit="cm" value={me.cm} min={130} max={210} onChange={(v) => set('cm', v)} />
        <Dial label={t('Weight', 'எடை')} unit="kg" value={me.kg} min={35} max={180} step={0.5} onChange={(v) => set('kg', v)} />
        <Choice<number> compact label={t('Your normal day', 'உன் ஒரு நாள்')} value={me.activity} onChange={(v) => set('activity', v)} options={[
          { id: 0, text: t('Sitting, no gym', 'உட்கார்ந்தே வேலை') }, { id: 1, text: t('Gym 1–3 days', 'Gym 1–3 நாள்') }, { id: 2, text: t('Gym 4–5 days', 'Gym 4–5 நாள்') },
          { id: 3, text: t('Gym 6 days', 'Gym 6 நாள்') }, { id: 4, text: t('Gym and heavy work', 'Gym + உடல் உழைப்பு') },
        ]} />
        <Choice<Goal> compact label={t('Goal', 'Goal')} value={me.goal} onChange={(v) => set('goal', v)} options={[
          { id: 'lose', text: t('Lose fat', 'Fat குறைக்க') }, { id: 'keep', text: t('Stay here', 'இப்படியே இருக்க') }, { id: 'gain', text: t('Gain muscle', 'Muscle ஏத்த') },
        ]} />
        {!kid && me.goal !== 'keep' && <Dial label={t('Target weight', 'Target எடை')} unit="kg" value={me.target} min={35} max={150} step={0.5} onChange={(v) => set('target', v)} />}
      </div>

      <div className="tool-out">
        {!kid && (
          <div className="big">
            <p>{me.goal === 'lose' ? t('Eat this much to lose fat', 'Fat குறைய இவ்ளோ சாப்பிடு') : me.goal === 'gain' ? t('Eat this much to grow', 'Muscle ஏற இவ்ளோ சாப்பிடு') : t('Eat this much to stay here', 'இப்படியே இருக்க இவ்ளோ சாப்பிடு')}</p>
            <b>{num(r.target)}</b><span>{t('calories a day', 'calorie, ஒரு நாளைக்கு')}</span>
          </div>
        )}
        {!kid && <MacroBar parts={macros} />}
        {!kid && (
          <p className="same">
            {t(
              `That protein is ${Math.round(r.protein / 6.3)} eggs, or ${num(Math.round(r.protein / 0.31 / 10) * 10)} g of chicken, or ${num(Math.round(r.protein / 0.52 / 10) * 10)} g of soya chunks. Mix them.`,
              `அந்த protein-க்கு ${Math.round(r.protein / 6.3)} முட்டை, இல்லனா ${num(Math.round(r.protein / 0.31 / 10) * 10)} g சிக்கன், இல்லனா ${num(Math.round(r.protein / 0.52 / 10) * 10)} g மீல் மேக்கர். கலந்து சாப்பிடு.`,
            )}
          </p>
        )}
        {kid && <p className="warn">{t('Under 18, your body is still growing, so this tool will not give you a calorie cut. Eat well, train with a coach, and ask a doctor about weight.', '18 வயசுக்கு கீழ உடம்பு இன்னும் வளருது, அதனால calorie குறைக்க சொல்ல மாட்டோம். நல்லா சாப்பிடு, coach கூட train பண்ணு, weight பத்தி doctor-கிட்ட கேளு.')}</p>}

        <div className="block">
          <h3>BMI <b>{fix(r.bmi).toFixed(1)}</b></h3>
          <BandMeter value={r.bmi} min={15} max={35} cuts={BMI_CUTS} names={bands} good={1} label={`BMI ${fix(r.bmi)}: ${bands[r.band]}`} />
          <p className="hint">{kid
            ? t('These bands are for adults. Below 18, a doctor uses growth charts.', 'இந்த அளவு பெரியவங்களுக்கு. 18-க்கு கீழ doctor growth chart பார்ப்பாங்க.')
            : t(`Healthy for your height: ${Math.ceil(lo)} to ${Math.floor(hi)} kg, by Indian cut-offs. Muscle also weighs, so check your waist too.`, `உன் உயரத்துக்கு healthy எடை: ${Math.ceil(lo)} – ${Math.floor(hi)} kg (இந்திய அளவு). Muscle-உம் எடை தான், அதனால இடுப்பு அளவும் பாரு.`)}</p>
        </div>

        <div className="stats">
          <Stat label={t('Water', 'தண்ணி')} value={fix(r.water)} unit={t('litres', 'லிட்டர்')} note={t('a day, more when you sweat', 'ஒரு நாளைக்கு')} />
          <Stat label={t('Body at rest burns', 'சும்மா இருந்தாலே எரியுறது')} value={num(r.bmr)} unit="kcal" />
          <Stat label={t('Your full day burns', 'ஒரு நாள் முழுக்க எரியுறது')} value={num(r.burn)} unit="kcal" />
        </div>
        {!kid && <p className="same">{forecast}{r.floored && ' ' + t('We stopped the cut at a safe minimum. Move more instead of eating less.', 'Safe அளவுக்கு கீழ குறைக்கல. சாப்பாட்டை குறைக்கறத விட அதிகமா நட.')}</p>}

        <details className="more">
          <summary>{t('Heart-rate zones for cardio', 'Cardio heart-rate zones')}<Icon name="plus" size={18} /></summary>
          <table className="zones">
            <thead><tr><th>{t('Zone', 'Zone')}</th><th>{t('Beats per minute', 'ஒரு நிமிஷத்துக்கு')}</th></tr></thead>
            <tbody>{r.zones.map(([a, b], i) => <tr key={i}><td><i style={{ ['--z' as string]: i }} />{zones[i]}</td><td>{a} – {b}</td></tr>)}</tbody>
          </table>
        </details>

        <div className="row">
          <WaLink text={report}>{t('Send to the coach', 'Coach-க்கு அனுப்பு')}</WaLink>
          {!kid && <button type="button" className="btn btn-ghost" onClick={() => openTool('food')}><span>{t('Count my food', 'சாப்பாடு count பண்ணு')}</span><Icon name="arrow" /></button>}
        </div>
      </div>
    </div>
  );
}
