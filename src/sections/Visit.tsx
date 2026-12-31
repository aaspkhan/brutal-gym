import { useEffect, useState } from 'react';
import { BATCHES, clock12, SITE, SUNDAY } from '../config/site';
import { useLang } from '../i18n/lang';
import { Heading } from '../ui/bits';
import { Icon } from '../ui/Icon';
import { gymStatus, useGymTime } from '../ui/time';

const C = 250;
const at = (h: number, r: number): [number, number] => {
  const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
  return [+(C + Math.cos(a) * r).toFixed(2), +(C + Math.sin(a) * r).toFixed(2)];
};
/** A ring slice from one hour to another. */
const slice = (from: number, to: number, r0: number, r1: number) => {
  const big = to - from > 12 ? 1 : 0;
  const [a, b] = at(from, r1), [c, d] = at(to, r1), [e, f] = at(to, r0), [g, h] = at(from, r0);
  return `M${a} ${b}A${r1} ${r1} 0 ${big} 1 ${c} ${d}L${e} ${f}A${r0} ${r0} 0 ${big} 0 ${g} ${h}Z`;
};
/** Baseline for a label inside a slice, always readable from outside or below. */
const track = (from: number, to: number, r: number) => {
  const mid = (from + to) / 2, low = mid > 6.5 && mid < 17.5, big = to - from > 12 ? 1 : 0;
  const [a, b] = at(low ? to : from, r), [c, d] = at(low ? from : to, r);
  return `M${a} ${b}A${r} ${r} 0 ${big} ${low ? 0 : 1} ${c} ${d}`;
};

/** The day drawn as a 24-hour weight plate. Midnight on top, noon at the bottom. */
function PlateClock({ sunday }: { sunday: boolean }) {
  const { t, lang } = useLang();
  const now = useGymTime();
  const live = now && (now.day === 0) === sunday ? now : null;
  const s = live ? gymStatus(live) : null;
  const parts = sunday
    ? [{ id: 's', cls: 'g', from: SUNDAY.from, to: SUNDAY.to, text: t('Open', 'Open') }]
    : BATCHES.map((b) => ({ id: b.id, cls: b.who === 'ladies' ? 'l' : 'g', from: b.from, to: b.to, text: b.who === 'ladies' ? t('Ladies', 'பெண்கள்') : t('Gents', 'ஆண்கள்') }));
  const [nx, ny] = live ? at(live.h, 214) : [0, 0], [mx, my] = live ? at(live.h, 118) : [0, 0];
  return (
    <svg className="clock" viewBox="0 0 500 500" role="img" lang={lang}
      aria-label={sunday ? t(`Sunday: open ${clock12(SUNDAY.from)} to ${clock12(SUNDAY.to)}`, `ஞாயிறு: ${clock12(SUNDAY.from)} முதல் ${clock12(SUNDAY.to)}`) : BATCHES.map((b) => `${b.who} ${clock12(b.from)} to ${clock12(b.to)}`).join(', ')}>
      <defs>
        <radialGradient id="ck" cx=".38" cy=".3" r=".9"><stop offset="0" stopColor="#26303e" /><stop offset=".55" stopColor="#121923" /><stop offset="1" stopColor="#06090d" /></radialGradient>
        <linearGradient id="ck2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3f7fb" /><stop offset=".5" stopColor="#8b9bad" /><stop offset="1" stopColor="#d9e2ec" /></linearGradient>
        {parts.map((p) => <path key={p.id} id={`tk-${p.id}`} d={track(p.from, p.to, (p.from + p.to) / 2 > 6.5 && (p.from + p.to) / 2 < 17.5 ? 179 : 161)} />)}
      </defs>
      <circle cx={C} cy={C} r="246" fill="url(#ck)" />
      <circle cx={C} cy={C} r="238" fill="none" stroke="#2b3848" strokeWidth="2" />
      <circle cx={C} cy={C} r="171" fill="none" stroke="#1a2330" strokeWidth="58" />
      {Array.from({ length: 24 }, (_, h) => {
        const [a, b] = at(h, 206), [c, d] = at(h, h % 6 ? 212 : 217);
        return <line key={h} x1={a} y1={b} x2={c} y2={d} stroke={h % 6 ? '#5b6b7e' : '#d9e2ec'} strokeWidth={h % 6 ? 2 : 3.5} />;
      })}
      {([[0, '12 AM'], [6, '6 AM'], [12, '12 PM'], [18, '6 PM']] as const).map(([h, x]) => {
        const [a, b] = at(h, h % 12 ? 220 : 226);
        return <text key={h} x={a} y={b} className="ck-h" transform={h % 12 ? `rotate(${h === 6 ? 90 : -90} ${a} ${b})` : undefined} textAnchor="middle" dominantBaseline="middle">{x}</text>;
      })}
      {parts.map((p) => (
        <g key={p.id} className={`ck-${p.cls}`} data-now={s?.open && live && live.h >= p.from && live.h < p.to ? '' : undefined}>
          <path d={slice(p.from + 0.05, p.to - 0.05, 143, 199)} />
          <text className="ck-t"><textPath href={`#tk-${p.id}`} startOffset="50%" textAnchor="middle">{p.text}</textPath></text>
        </g>
      ))}
      <circle cx={C} cy={C} r="118" fill="url(#ck)" stroke="#2b3848" strokeWidth="2" />
      <circle cx={C} cy={C} r="34" fill="url(#ck2)" /><circle cx={C} cy={C} r="25" fill="#05070a" />
      {live && <g className="ck-pin"><line x1={mx} y1={my} x2={nx} y2={ny} /><circle cx={nx} cy={ny} r="9" /></g>}
      <text x={C} y="196" className="ck-c" textAnchor="middle">{live ? clock12(Math.floor(live.h * 60) / 60) : sunday ? t('Sunday', 'ஞாயிறு') : t('Mon to Sat', 'திங்கள் – சனி')}</text>
      <text x={C} y="318" className="ck-s" textAnchor="middle">{live ? (s?.open ? t('Open now', 'இப்போ open') : t('Between batches', 'அடுத்த batch வரை')) : ''}</text>
    </svg>
  );
}

export function Visit() {
  const { t } = useLang();
  const now = useGymTime();
  const [sunday, setSunday] = useState(false);
  const today = now?.day;
  useEffect(() => { if (today !== undefined) setSunday(today === 0); }, [today]);
  const [l1, l2] = t<readonly string[]>(SITE.address.en, SITE.address.ta);
  const q = encodeURIComponent('BRUTAL FITNESS UNISEX, Babu Rao St, Muthaiya Nagar, Cuddalore 607002');
  return (
    <section className="visit" id="visit" aria-labelledby="visit-h">
      <div className="wrap">
        <Heading id="visit-h" sub={t('Separate hours for gents and ladies, six days a week.', 'வாரத்துல ஆறு நாள், ஆண்களுக்கும் பெண்களுக்கும் தனித்தனி நேரம்.')}>{t('When and where', 'எப்போ, எங்க')}</Heading>
        <div className="visit-grid">
          <div className="visit-when">
            <PlateClock sunday={sunday} />
            <div className="visit-list">
              <div className="seg" role="group" aria-label={t('Day', 'நாள்')}>
                <button type="button" aria-pressed={!sunday} onClick={() => setSunday(false)}>{t('Mon to Sat', 'திங்கள் – சனி')}</button>
                <button type="button" aria-pressed={sunday} onClick={() => setSunday(true)}>{t('Sunday', 'ஞாயிறு')}</button>
              </div>
              <ul className="hours">
                {sunday
                  ? <li><span>{t('Open', 'Open')}</span><b>{clock12(SUNDAY.from)} – {clock12(SUNDAY.to)}</b></li>
                  : BATCHES.map((b) => (
                    <li key={b.id} data-who={b.who}><span>{b.who === 'ladies' ? t('Ladies', 'பெண்கள்') : b.from < 12 ? t('Gents, morning', 'ஆண்கள், காலை') : t('Gents, evening', 'ஆண்கள், மாலை')}</span><b>{clock12(b.from)} – {clock12(b.to)}</b></li>
                  ))}
              </ul>
              <p className="small">{t('Hours can change on festival days. Message us before your first visit.', 'பண்டிகை நாள்ல நேரம் மாறலாம். முதல் தடவை வர்றதுக்கு முன்னாடி message பண்ணு.')}</p>
            </div>
          </div>
          <div className="visit-where">
            <iframe title={t('Map to Brutal Fitness Unisex', 'Brutal Fitness Unisex map')} src={`https://www.google.com/maps?q=${q}&ll=${SITE.geo.lat},${SITE.geo.lng}&z=17&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            <address>
              <p><b>{l1}</b><br />{l2}</p>
              <p className="small">{t('Near Shri Padaleeswarar Temple. Tirupadripulyur railway station is about 600 m away.', 'ஸ்ரீ பாடலீஸ்வரர் கோவில் பக்கத்துல. திருப்பாதிரிப்புலியூர் ரயில் நிலையம் சுமார் 600 மீட்டர்.')}</p>
              <div className="row">
                <a className="btn btn-dark" href={SITE.mapLink} target="_blank" rel="noopener"><Icon name="pin" /><span>{t('Get directions', 'வழி காட்டு')}</span></a>
                {SITE.phones.map((p) => <a key={p.tel} className="tel" href={`tel:${p.tel}`}><Icon name="phone" size={18} />{p.text}</a>)}
              </div>
            </address>
          </div>
        </div>
      </div>
    </section>
  );
}
