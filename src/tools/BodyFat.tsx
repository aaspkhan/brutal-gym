import { useLang, type Pair } from '../i18n/lang';
import { Choice, Dial, WaLink } from '../ui/bits';
import { useStored } from '../ui/store';
import { bodyFat, FAT_CUTS, fatBand, fix, WAIST_LIMIT, type Sex } from './calc';
import { BandMeter, Stat } from './parts';
import { useProfile } from './profile';

const BANDS: Pair[] = [['Low', 'கம்மி'], ['Athlete', 'Athlete'], ['Fit', 'Fit'], ['Average', 'சராசரி'], ['High', 'அதிகம்']];

/** Where the tape goes. */
function TapeGuide({ sex }: { sex: Sex }) {
  const { t } = useLang();
  const waist = sex === 'm' ? 150 : 138;
  return (
    <svg className="tape" viewBox="0 0 240 250" role="img" aria-label={t('Measure the neck below the voice box, the waist, and the hips at the widest point', 'கழுத்து, இடுப்பு அளவு எங்க எடுக்கணும்')}>
      <path className="tape-body" d={sex === 'm'
        ? 'M120 8c15 0 23 11 22 26-1 12-6 21-11 26l1 10c14 6 32 8 41 18 9 11 11 40 14 68l-13 3c-4-18-8-36-13-46 0 22-5 38-7 54-2 20 1 44 1 75h-32l-3-54-3 54H85c0-31 3-55 1-75-2-16-7-32-7-54-5 10-9 28-13 46l-13-3c3-28 5-57 14-68 9-10 27-12 41-18l1-10c-5-5-10-14-11-26-1-15 7-26 22-26Z'
        : 'M120 8c14 0 22 11 21 26-1 12-6 21-10 26l1 10c12 5 27 7 35 16 8 10 12 40 16 68l-12 4c-5-18-11-34-16-44-1 16-8 26-8 38 0 14 14 24 16 42 2 16-1 30-2 48h-36l-5-46-5 46H79c-1-18-4-32-2-48 2-18 16-28 16-42 0-12-7-22-8-38-5 10-11 26-16 44l-12-4c4-28 8-58 16-68 8-9 23-11 35-16l1-10c-4-5-9-14-10-26-1-15 7-26 21-26Z'} />
      <g className="tape-line">
        <ellipse cx="120" cy="66" rx="16" ry="4.5" /><ellipse cx="120" cy={waist} rx={sex === 'm' ? 39 : 29} ry="7" />
        {sex === 'f' && <ellipse cx="120" cy="188" rx="43" ry="8" />}
      </g>
      <g className="tape-tag">
        <path d={`M140 66H200M${sex === 'm' ? 162 : 152} ${waist}H200${sex === 'f' ? 'M166 188H200' : ''}`} />
        <text x="204" y="70">{t('Neck', 'கழுத்து')}</text><text x="204" y={waist + 4}>{t('Waist', 'இடுப்பு')}</text>
        {sex === 'f' && <text x="204" y="192">{t('Hips', 'Hip')}</text>}
      </g>
    </svg>
  );
}

export default function BodyFat() {
  const { t } = useLang();
  const [me, setMe] = useProfile();
  const [tape, setTape] = useStored('tape', { neck: 37, waist: 86, hip: 98 });
  const up = (x: Partial<typeof tape>) => setTape((p) => ({ ...p, ...x }));
  const pct = bodyFat(me.sex, me.cm, tape.neck, tape.waist, tape.hip);
  const ok = Number.isFinite(pct) && pct > 2 && pct < 60;
  const band = ok ? fatBand(me.sex, pct) : 0;
  const names = BANDS.map((b) => t(b));
  const wide = tape.waist >= WAIST_LIMIT[me.sex];

  return (
    <div className="tool">
      <div className="tool-in">
        <Choice<Sex> compact label={t('You are', 'நீ')} value={me.sex} onChange={(v) => setMe((p) => ({ ...p, sex: v }))} options={[{ id: 'm', text: t('Male', 'ஆண்') }, { id: 'f', text: t('Female', 'பெண்') }]} />
        <Dial label={t('Height', 'உயரம்')} unit="cm" value={me.cm} min={130} max={210} onChange={(v) => setMe((p) => ({ ...p, cm: v }))} />
        <Dial label={t('Weight', 'எடை')} unit="kg" value={me.kg} min={35} max={180} step={0.5} onChange={(v) => setMe((p) => ({ ...p, kg: v }))} />
        <Dial label={t('Neck', 'கழுத்து')} unit="cm" value={tape.neck} min={25} max={60} step={0.5} onChange={(v) => up({ neck: v })} />
        <Dial label={me.sex === 'm' ? t('Waist, at the navel', 'இடுப்பு, தொப்புள் கிட்ட') : t('Waist, at the narrowest', 'இடுப்பு, ஒல்லியான இடத்துல')} unit="cm" value={tape.waist} min={50} max={160} step={0.5} onChange={(v) => up({ waist: v })} />
        {me.sex === 'f' && <Dial label={t('Hips, at the widest', 'Hip, அகலமான இடத்துல')} unit="cm" value={tape.hip} min={65} max={170} step={0.5} onChange={(v) => up({ hip: v })} />}
      </div>
      <div className="tool-out">
        <div className="fat-top">
          <div className="big">
            <p>{t('Body fat', 'Body fat')}</p>
            {ok ? <><b>{fix(pct).toFixed(1)}</b><span>%</span></> : <span>{t('Check the tape numbers', 'அளவை மறுபடி பாரு')}</span>}
          </div>
          <TapeGuide sex={me.sex} />
        </div>
        {ok ? (
          <>
            <BandMeter value={pct} min={2} max={me.sex === 'm' ? 35 : 42} cuts={FAT_CUTS[me.sex]} names={names} good={2} label={`${fix(pct)}%: ${names[band]}`} />
            <div className="stats">
              <Stat label={t('Muscle, bone, water', 'Muscle, எலும்பு, தண்ணி')} value={fix(me.kg * (1 - pct / 100))} unit="kg" />
              <Stat label={t('Fat', 'Fat')} value={fix((me.kg * pct) / 100)} unit="kg" />
              <Stat label={t('Waist', 'இடுப்பு')} value={tape.waist} unit="cm" note={wide ? t(`Aim below ${WAIST_LIMIT[me.sex]} cm`, `${WAIST_LIMIT[me.sex]} cm-க்கு கீழ கொண்டு வா`) : t('In the safe range', 'Safe அளவு')} />
            </div>
            {wide && <p className="same">{t('Belly fat raises the risk of sugar and heart trouble. This is the first number to bring down.', 'தொப்பை அதிகமா இருந்தா sugar, heart problem வர வாய்ப்பு அதிகம். முதல்ல குறைக்க வேண்டியது இது தான்.')}</p>}
            <WaLink text={[
              t('My body fat check', 'என் body fat அளவு'), `${me.sex === 'm' ? t('Male', 'ஆண்') : t('Female', 'பெண்')}, ${me.cm} cm, ${me.kg} kg`,
              `${t('Body fat', 'Body fat')}: ${fix(pct)}% (${names[band]})`, `${t('Waist', 'இடுப்பு')}: ${tape.waist} cm`, t('What should I do next?', 'அடுத்து என்ன பண்ணணும்?'),
            ].join('\n')}>{t('Send to the coach', 'Coach-க்கு அனுப்பு')}</WaLink>
          </>
        ) : <p className="warn">{t('The waist has to be bigger than the neck for this to work.', 'இடுப்பு அளவு கழுத்தை விட அதிகமா இருக்கணும்.')}</p>}
        <p className="hint">{t('US Navy tape method, usually within 3 to 4 percent. Tape snug, not tight, before breakfast.', 'US Navy tape முறை, 3–4% முன்ன பின்ன இருக்கலாம். காலையில சாப்பிடறதுக்கு முன்னாடி, tape-அ இறுக்காம எடு.')}</p>
      </div>
    </div>
  );
}
