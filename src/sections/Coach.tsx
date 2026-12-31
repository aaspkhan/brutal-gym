import { SITE } from '../config/site';
import { useLang } from '../i18n/lang';
import { WaLink } from '../ui/bits';
import { Icon } from '../ui/Icon';
import { useParallax } from '../ui/parallax';

export function Coach() {
  const { t } = useLang();
  const a = useParallax<HTMLDivElement>();
  const b = useParallax<HTMLDivElement>();
  return (
    <section className="coach" id="coach" aria-labelledby="coach-h">
      <div className="poster poster-coach" ref={a}>
        <p className="poster-word" aria-hidden="true">Jagan</p>
        <img className="poster-man" src="/img/people/coach.webp" width={794} height={960} loading="lazy" decoding="async" alt={t('Coach Jagan Varadharaj', 'மாஸ்டர் ஜெகன் வரதராஜ்')} />
        <div className="poster-copy">
          <h2 className="h2" id="coach-h"><span>{t('Jagan Varadharaj', 'வ. ஜெகன் வரதராஜ்')}</span></h2>
          <p className="poster-role">{t('Founder and master, Team Brutal', 'Founder, மாஸ்டர், Team Brutal')}</p>
          <p>{t(
            'Contest prep coach with a Diploma in APT Level 1 and CNT. From your first squat to your first stage, he is on the floor with you.',
            'Contest prep coach. Diploma in APT Level 1, CNT. முதல் squat-ல இருந்து முதல் மேடை வரைக்கும் கூடவே.',
          )}</p>
          <blockquote>
            <p lang="en">“Don’t come with a half-a** mindset.”</p>
            <cite>{t('His rule, straight from his Instagram', 'அவர் Instagram-ல போட்ட rule')}</cite>
          </blockquote>
          <div className="row">
            <WaLink className="btn btn-main" text={t('Hi Jagan master, I want to train with you.', 'வணக்கம் ஜெகன் மாஸ்டர், உங்ககிட்ட train பண்ணணும்.')}>{t('Message the coach', 'மாஸ்டர்கிட்ட பேசு')}</WaLink>
            <a className="btn btn-ghost" href={SITE.instagram.coach.url} target="_blank" rel="noopener"><Icon name="instagram" /><span>{t('Follow him', 'Follow பண்ணு')}</span></a>
          </div>
        </div>
      </div>

      <div className="poster poster-champ" ref={b}>
        <p className="poster-word" aria-hidden="true">Champion</p>
        <img className="poster-man" src="/img/people/champ.webp" width={1171} height={1180} loading="lazy" decoding="async"
          alt={t('An athlete with medals and garlands holding the Mr. Cuddalore 2026 trophy with a man in a white shirt', 'Medal, மாலை, Mr. Cuddalore 2026 trophy-யோட athlete')} />
        <div className="poster-copy">
          <h3 className="h2"><span>{t('Mr. Cuddalore 2026', 'மிஸ்டர் கடலூர் 2026')}</span></h3>
          <dl className="medals">
            <div><dt>{t('65 kg class', '65 kg பிரிவு')}</dt><dd>{t('First prize', 'முதல் பரிசு')}</dd></div>
            <div><dt>{t('Champion of Champion', 'Champion of Champion')}</dt><dd>{t('Runner-up', 'Runner-up')}</dd></div>
          </dl>
          <p>{t('Team Brutal went to the stage and came home with the trophy. The same coaching is waiting for you, medal or no medal.', 'Team Brutal மேடை ஏறி trophy-யோட வந்தாங்க. அதே coaching உனக்கும், medal வேணும்னாலும் வேணாம்னாலும்.')}</p>
        </div>
      </div>
    </section>
  );
}
