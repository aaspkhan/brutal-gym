import { useState } from 'react';
import { useLang } from '../i18n/lang';
import { Icon } from '../ui/Icon';
import { BACK, FRONT, type Part } from './body';
import { EXERCISES, KITS, MUSCLES, type Muscle } from './exercises';

/** Fingers miss thin muscles: take the nearest one within a few pixels of the tap. */
const nearest = (x: number, y: number) => {
  for (const r of [0, 5, 10, 16]) {
    for (let a = 0; a < (r ? 10 : 1); a++) {
      const el = document.elementFromPoint(x + r * Math.cos((a * Math.PI) / 5), y + r * Math.sin((a * Math.PI) / 5));
      const m = el instanceof SVGElement ? el.dataset.m : undefined;
      if (m) return m as Muscle;
    }
  }
  return null;
};

function Body({ parts, on, hot, pick, over, label }: { parts: Part[]; on: Muscle; hot: Muscle | null; pick: (m: Muscle) => void; over: (m: Muscle | null) => void; label: string }) {
  const half = (key: string) => parts.map((x, i) => (
    <path key={key + i} d={x.d} className={x.m ? 'mu' : 'mu-off'} data-on={(x.m && x.m === on) || undefined} data-hot={(x.m && x.m === hot) || undefined} data-m={x.m || undefined}
      onPointerEnter={x.m ? () => over(x.m) : undefined} />
  ));
  return (
    <figure>
      <svg viewBox="0 0 220 460" aria-hidden="true" onPointerLeave={() => over(null)} onClick={(e) => { const m = nearest(e.clientX, e.clientY); if (m) pick(m); }}>
        <g>{half('r')}</g>
        <g transform="translate(220 0) scale(-1 1)">{half('l')}</g>
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

const FRONT_M: Muscle[] = ['chest', 'shoulders', 'biceps', 'forearms', 'abs', 'obliques', 'quads', 'inner'];
const BACK_M: Muscle[] = ['lats', 'traps', 'rear', 'triceps', 'lower', 'glutes', 'hams', 'calves'];

export default function MuscleMap() {
  const { t } = useLang();
  const [on, setOn] = useState<Muscle>('chest');
  const [hot, setHot] = useState<Muscle | null>(null);
  const m = MUSCLES[on];
  const list = [...EXERCISES.filter((e) => e.muscle === on), ...EXERCISES.filter((e) => e.muscle !== on && e.also?.includes(on)).slice(0, 3)];
  return (
    <div className="tool tool-muscle">
      <div className="tool-in">
        <div className="bodies">
          <Body parts={FRONT} on={on} hot={hot} pick={setOn} over={setHot} label={t('Front', 'முன்பக்கம்')} />
          <Body parts={BACK} on={on} hot={hot} pick={setOn} over={setHot} label={t('Back', 'பின்பக்கம்')} />
        </div>
        <div className="choice-row muscles" role="group" aria-label={t('Muscles', 'Muscles')}>
          {[...FRONT_M, ...BACK_M].map((k) => (
            <button key={k} type="button" className="chip" aria-pressed={k === on} data-on={k === on || undefined} onClick={() => setOn(k)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHot(k); }} onPointerLeave={() => setHot(null)}>
              <span>{t(MUSCLES[k].name)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="tool-out">
        <div className="mm-top"><h3>{t(m.name)}</h3><p>{t(m.plain)}</p></div>
        <ul className="moves" key={on}>
          {list.map((e) => (
            <li key={e.id}>
              <p><b>{e.name}</b><small>{t(KITS[e.kit])}</small>{e.easy && <em>{t('Good for beginners', 'புதுசா வர்றவங்களுக்கு ok')}</em>}</p>
              <p>{t(e.cue)}</p>
              <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${e.name} correct form`)}`} target="_blank" rel="noopener" aria-label={`${t('Form video', 'Form video')}: ${e.name}`}><Icon name="play" size={15} />{t('Form video', 'Form video')}</a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
