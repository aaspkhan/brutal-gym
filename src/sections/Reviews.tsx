import { SITE } from '../config/site';
import { useLang, type Pair } from '../i18n/lang';
import { useSeen } from '../ui/bits';
import { Icon } from '../ui/Icon';

/** What the Google reviews keep mentioning, in our words. */
const THEMES: Pair[] = [
  ['Good trainers', 'நல்ல trainers'],
  ['Imported equipment', 'Imported equipment'],
  ['Friendly atmosphere', 'Friendly-யான இடம்'],
  ['Plenty of space', 'நல்ல இடவசதி'],
];

export function Reviews() {
  const { t } = useLang();
  const ref = useSeen<HTMLDivElement>();
  const { rating, reviews } = SITE.google;
  return (
    <section className="reviews" aria-labelledby="rev-h">
      <div className="wrap reviews-in" ref={ref}>
        <div className="score">
          <h2 className="score-n" id="rev-h">{rating.toFixed(1)}<span className="sr"> {t('out of 5 on Google', '/ 5, Google')}</span></h2>
          <p className="stars" aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <Icon key={i} name="star" size={22} />)}</p>
          <p>{t(`From the first ${reviews} reviews on Google.`, `Google-ல முதல் ${reviews} review-ல இருந்து.`)}</p>
        </div>
        <div className="say">
          <blockquote>
            <p lang="en">“Best gym in Cuddalore for weight loss and muscle building.”</p>
            <cite>Karthi Karthi, {t('Google review', 'Google review')}</cite>
          </blockquote>
          <p className="say-more">{t('Members also mention:', 'மத்தவங்க சொன்னது:')}</p>
          <ul className="themes">{THEMES.map((x) => <li key={x[0]}>{t(x)}</li>)}</ul>
          <a className="btn btn-ghost" href={SITE.mapLink} target="_blank" rel="noopener"><span>{t('Read or write a review', 'Review படி, எழுது')}</span><Icon name="arrow" /></a>
        </div>
      </div>
    </section>
  );
}
