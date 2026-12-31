import { useMemo, useState } from 'react';
import { useLang } from '../i18n/lang';
import { cx, WaLink } from '../ui/bits';
import { Icon } from '../ui/Icon';
import { openTool } from '../ui/open';
import { dayKey, useStored } from '../ui/store';
import { bodyPlan } from './calc';
import { FOODS, foodById, GROUPS, type FoodGroup } from './foods';
import { Fill, MacroBar } from './parts';
import { useProfile } from './profile';

type Plate = Record<string, number>;

export default function FoodCounter() {
  const { t } = useLang();
  const [me] = useProfile();
  const goal = useMemo(() => bodyPlan(me), [me]);
  const [saved, setSaved] = useStored<{ day: string; plate: Plate }>('food', { day: dayKey(), plate: {} });
  const plate = saved.day === dayKey() ? saved.plate : {};   // a new day starts empty
  const [group, setGroup] = useState<FoodGroup>('tiffin');
  const [q, setQ] = useState('');

  const add = (id: string, d: number) => {
    const n = Math.max(0, (plate[id] ?? 0) + d), next = { ...plate, [id]: n };
    if (!n) delete next[id];
    setSaved({ day: dayKey(), plate: next });
  };

  const rows = Object.entries(plate).flatMap(([id, n]) => { const f = foodById.get(id); return f ? [{ f, n }] : []; });
  const sum = rows.reduce((a, { f, n }) => ({ kcal: a.kcal + f.kcal * n, p: a.p + f.p * n, c: a.c + f.c * n, f: a.f + f.f * n }), { kcal: 0, p: 0, c: 0, f: 0 });
  const find = q.trim().toLowerCase();
  const list = find ? FOODS.filter((f) => f.name.some((n) => n.toLowerCase().includes(find))) : FOODS.filter((f) => f.group === group);
  const left = goal.target - sum.kcal;

  const text = [
    t('My food today', 'இன்னைக்கு என் சாப்பாடு'),
    ...rows.map(({ f, n }) => `${t(f.name)} × ${n} (${t(f.unit)})`),
    '', `${Math.round(sum.kcal)} kcal, protein ${Math.round(sum.p)} g, carbs ${Math.round(sum.c)} g, fat ${Math.round(sum.f)} g`,
    t('How is this? What should I change?', 'இது ok-வா? என்ன மாத்தணும்?'),
  ].join('\n');

  return (
    <div className="tool">
      <div className="tool-in">
        <label className="search"><Icon name="search" size={18} /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search: idli, biryani, egg…', 'தேடு: இட்லி, பிரியாணி, முட்டை…')} aria-label={t('Search food', 'சாப்பாடு தேடு')} /></label>
        {!find && <div className="seg seg-scroll" role="group" aria-label={t('Food type', 'வகை')}>{GROUPS.map((g) => <button key={g.id} type="button" aria-pressed={g.id === group} onClick={() => setGroup(g.id)}>{t(g.name)}</button>)}</div>}
        <ul className="foods">
          {list.map((f) => (
            <li key={f.id} className={cx(!!plate[f.id] && 'on')}>
              <button type="button" onClick={() => add(f.id, 1)}>
                <span><span className="sr">{t('Add', 'சேர்')} </span><b>{t(f.name)}</b><small>{t(f.unit)}</small></span>
                <span className="foods-n">{f.kcal}<small>kcal</small></span>
                <span className="foods-n">{f.p}<small>{t('g protein', 'g protein')}</small></span>
                <i>{plate[f.id] ? `×${plate[f.id]}` : <Icon name="plus" size={18} />}</i>
              </button>
            </li>
          ))}
          {!list.length && <li className="empty">{t('Not in the list yet. Try a simpler word, or add something close to it.', 'List-ல இல்ல. வேற பேர்ல தேடு, இல்லனா அது மாதிரி ஒண்ணை சேர்.')}</li>}
        </ul>
      </div>

      <div className="tool-out">
        <div className="big">
          <p>{left >= 0 ? t('Left for today', 'இன்னைக்கு மீதி') : t('Over for today', 'இன்னைக்கு அதிகம்')}</p>
          <b>{Math.abs(Math.round(left)).toLocaleString('en-IN')}</b><span>{t('calories', 'calorie')}</span>
        </div>
        <Fill label={t('Calories', 'Calorie')} value={sum.kcal} goal={goal.target} unit="kcal" over={t('Above your target. One day does not matter, a month does.', 'Target-அ தாண்டிருச்சு. ஒரு நாள் பரவால்ல, மாசம் முழுக்க இப்படி இருக்கக்கூடாது.')} />
        <Fill label={t('Protein', 'Protein')} value={sum.p} goal={goal.protein} unit="g" />
        {rows.length > 0 ? (
          <>
            <MacroBar parts={[
              { id: 'p', name: t('Protein', 'Protein'), g: sum.p, kcal: sum.p * 4 },
              { id: 'c', name: t('Carbs', 'Carbs'), g: sum.c, kcal: sum.c * 4 },
              { id: 'f', name: t('Fat', 'Fat'), g: sum.f, kcal: sum.f * 9 },
            ]} />
            <ul className="plate-list">
              {rows.map(({ f, n }) => (
                <li key={f.id}>
                  <span><b>{t(f.name)}</b><small>{Math.round(f.kcal * n)} kcal</small></span>
                  <span className="step">
                    <button type="button" aria-label={t(`One less ${f.name[0]}`, `${f.name[1]} ஒண்ணு கம்மி`)} onClick={() => add(f.id, -1)}><Icon name="minus" size={16} /></button>
                    <b>{n}</b>
                    <button type="button" aria-label={t(`One more ${f.name[0]}`, `${f.name[1]} ஒண்ணு அதிகம்`)} onClick={() => add(f.id, 1)}><Icon name="plus" size={16} /></button>
                  </span>
                </li>
              ))}
            </ul>
            <div className="row">
              <WaLink text={text}>{t('Send my day to the coach', 'Coach-க்கு அனுப்பு')}</WaLink>
              <button type="button" className="btn btn-ghost" onClick={() => setSaved({ day: dayKey(), plate: {} })}><Icon name="trash" size={18} /><span>{t('Clear', 'அழி')}</span></button>
            </div>
          </>
        ) : (
          <div className="empty">
            <p>{t('Tap what you ate today. The totals build up here.', 'இன்னைக்கு என்ன சாப்பிட்டனு tap பண்ணு. Total இங்க வரும்.')}</p>
            <button type="button" className="link" onClick={() => openTool('body')}>{t('Targets look wrong? Set your body details first.', 'Target சரியா இல்லையா? முதல்ல உன் details போடு.')}</button>
          </div>
        )}
        <p className="hint">{t('Portions are typical home and hotel sizes, so read these as good estimates.', 'வீடு, ஹோட்டல்ல கிடைக்கற சாதாரண அளவு. அதனால இது estimate தான்.')}</p>
      </div>
    </div>
  );
}
