import { SITE } from '../config/site';
import { useLang } from '../i18n/lang';
import { useSeen, WaLink } from '../ui/bits';
import { Icon } from '../ui/Icon';
import { NAV } from './Header';
import { replayIntro } from './Hero';

export function Footer() {
  const { t } = useLang();
  const eyes = useSeen<HTMLDivElement>('0px 0px -30% 0px');
  const [l1, l2] = t<readonly string[]>(SITE.address.en, SITE.address.ta);
  return (
    <footer className="foot">
      <div className="foot-eyes" ref={eyes} aria-hidden="true"><img src="/img/eyes.webp" width={572} height={184} alt="" loading="lazy" /></div>
      <div className="wrap foot-call">
        <p className="h1">{t('The pack is waiting.', 'படை காத்திருக்கு.')}</p>
        <WaLink text={t('Hi Brutal Fitness, I am ready to start.', 'வணக்கம் Brutal Fitness, நான் ready.')}>{t('I am in', 'நானும் வர்றேன்')}</WaLink>
      </div>
      <div className="wrap foot-grid">
        <div className="foot-id">
          <img src="/img/wolf-mark.webp" width={64} height={64} alt="" loading="lazy" />
          <p><b>{SITE.name}</b><br />{l1}<br />{l2}</p>
        </div>
        <nav aria-label={t('Footer', 'Footer')}>{NAV.map((n) => <a key={n.id} href={`#${n.id}`}>{t(n.name)}</a>)}</nav>
        <div className="foot-links">
          {SITE.phones.map((p) => <a key={p.tel} href={`tel:${p.tel}`}><Icon name="phone" size={17} />{p.text}</a>)}
          <a href={SITE.instagram.gym.url} target="_blank" rel="noopener"><Icon name="instagram" size={17} />{t('Gym on Instagram', 'Gym Instagram')}</a>
          <button type="button" onClick={replayIntro}><Icon name="replay" size={17} />{t('Play the intro again', 'Intro மறுபடி பாரு')}</button>
        </div>
      </div>
      <div className="wrap foot-end">
        <p>© {SITE.offer.year} {SITE.name}</p>
        {!SITE.live && <p>{t('Preview made for Brutal Fitness. Not the official website yet.', 'Brutal Fitness-க்காக செஞ்ச preview. இன்னும் official website இல்ல.')}</p>}
        {SITE.credit.name && <p>{t('Website by', 'Website:')} {SITE.credit.url ? <a href={SITE.credit.url} target="_blank" rel="noopener">{SITE.credit.name}</a> : SITE.credit.name}</p>}
      </div>
    </footer>
  );
}
