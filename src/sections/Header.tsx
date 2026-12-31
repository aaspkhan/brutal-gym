import { useEffect, useRef, useState } from 'react';
import { BATCHES, clock12, SITE } from '../config/site';
import { useLang, type Pair } from '../i18n/lang';
import { WaLink } from '../ui/bits';
import { Icon } from '../ui/Icon';
import { sound } from '../ui/sound';
import { gymStatus, useGymTime } from '../ui/time';

export const NAV: { id: string; name: Pair }[] = [
  { id: 'training', name: ['Training', 'Training'] },
  { id: 'gallery', name: ['Gallery', 'Gallery'] },
  { id: 'tools', name: ['Tools', 'Tools'] },
  { id: 'coach', name: ['Coach', 'Coach'] },
  { id: 'visit', name: ['Timings', 'நேரம்'] },
  { id: 'join', name: ['Join', 'சேர'] },
];

const WHO: Record<(typeof BATCHES)[number]['who'], Pair> = {
  gents: ['Gents batch', 'ஆண்கள் batch'],
  ladies: ['Ladies batch', 'பெண்கள் batch'],
};

/** "Gents batch on now, till 10 AM" */
export function useStatusText() {
  const now = useGymTime();
  const { t } = useLang();
  if (!now) return null;
  const s = gymStatus(now);
  if (s.open) {
    const till = clock12(s.until);
    const who = s.batch ? t(WHO[s.batch.who]) : t('Open', 'Open');
    return { open: true, text: t(`${who} on now, till ${till}`, `${who} நடக்குது, ${till} வரை`) };
  }
  const at = clock12(s.from);
  const who = s.next ? t(WHO[s.next.who]) : t('Gym opens', 'Gym open');
  return {
    open: false,
    text: s.tomorrow ? t(`${who} tomorrow, ${at}`, `${who} நாளைக்கு ${at}`) : t(`${who} at ${at}`, `${who} ${at}-க்கு`),
  };
}

export function Status({ className = '' }: { className?: string }) {
  const s = useStatusText();
  return <p className={`status ${className}`} data-open={s?.open || undefined}>{s ? s.text : '\u00a0'}</p>;
}

export function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <button type="button" className="lang" onClick={() => setLang(lang === 'en' ? 'ta' : 'en')} lang={lang === 'en' ? 'ta' : 'en'}
      aria-label={lang === 'en' ? 'தமிழில் பார்க்க (switch to Tamil)' : 'Switch to English'}>
      {lang === 'en' ? 'தமிழ்' : 'English'}
    </button>
  );
}

function SoundSwitch() {
  const { t } = useLang();
  const [on, set] = useState(false);
  useEffect(() => sound.subscribe(set), []);
  return (
    <button type="button" className="icon-btn" aria-pressed={on} aria-label={t('Sound', 'Sound')} title={on ? t('Sound on', 'Sound on') : t('Sound off', 'Sound off')}
      onClick={() => { sound.set(!on); if (!on) sound.play('clank', 0.7); }}>
      <Icon name={on ? 'sound' : 'mute'} size={20} />
    </button>
  );
}

export function Header() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const sheet = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const on = () => setSolid(scrollY > innerHeight * 0.55);
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    const d = sheet.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <header className="top" data-solid={solid || undefined}>
      <a className="brand" href="#top">
        <img src="/img/wolf-mark.webp" width={46} height={46} alt="" />
        <span><b>Brutal</b>{' '}<i>Fitness Unisex</i></span>
      </a>
      <nav className="top-nav" aria-label={t('Main', 'Main')}>
        {NAV.slice(0, 5).map((n) => <a key={n.id} href={`#${n.id}`}>{t(n.name)}</a>)}
      </nav>
      <div className="top-end">
        <Status />
        <SoundSwitch />
        <LangSwitch />
        <WaLink className="btn btn-main btn-s top-wa" text={t('Hi Brutal Fitness, I want to join. Please share the details.', 'வணக்கம் Brutal Fitness, நான் join பண்ணணும். Details அனுப்புங்க.')}>
          {t('Join now', 'Join பண்ணு')}
        </WaLink>
        <button type="button" className="icon-btn top-menu" aria-label={t('Menu', 'Menu')} aria-expanded={open} onClick={() => setOpen(true)}><Icon name="menu" size={24} /></button>
      </div>

      <dialog ref={sheet} className="sheet" onClose={() => setOpen(false)} aria-label={t('Menu', 'Menu')}
        onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
        <div className="sheet-in">
          <button type="button" className="icon-btn sheet-x" aria-label={t('Close menu', 'மூடு')} onClick={() => setOpen(false)}><Icon name="close" size={24} /></button>
          <nav>{NAV.map((n) => <a key={n.id} href={`#${n.id}`} onClick={() => setOpen(false)}>{t(n.name)}</a>)}</nav>
          <Status />
          <div className="sheet-links">
            {SITE.phones.map((p) => <a key={p.tel} href={`tel:${p.tel}`}><Icon name="phone" size={18} />{p.text}</a>)}
            <a href={SITE.instagram.gym.url} target="_blank" rel="noopener"><Icon name="instagram" size={18} />Instagram</a>
          </div>
        </div>
      </dialog>
    </header>
  );
}

/** Thumb-reach bar on phones: call, or chat. */
export function MobileBar() {
  const { t } = useLang();
  return (
    <div className="thumb">
      <a className="btn btn-ghost" href={`tel:${SITE.phones[0].tel}`}><Icon name="phone" size={19} /><span>{t('Call', 'Call')}</span></a>
      <WaLink text={t('Hi Brutal Fitness, I want to join. Please share the details.', 'வணக்கம் Brutal Fitness, நான் join பண்ணணும். Details அனுப்புங்க.')}>{t('WhatsApp to join', 'WhatsApp பண்ணு')}</WaLink>
    </div>
  );
}
