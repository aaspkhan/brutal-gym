import { inr, SITE } from '../config/site';
import { useLang } from '../i18n/lang';
import { useSeen, WaLink } from '../ui/bits';

export function Offer() {
  const { t } = useLang();
  const ref = useSeen<HTMLDivElement>();
  const { price, days, year, active } = SITE.offer;
  if (!active) return null;
  const perDay = Math.ceil(price / days);
  return (
    <section className="offer" aria-labelledby="offer-h">
      <div className="offer-in" ref={ref}>
        <p className="offer-price" aria-hidden="true">{inr(price)}</p>
        <div className="offer-text">
          <h2 className="h3" id="offer-h">
            <span className="sr">{inr(price)}. </span>
            {t(`One full year. ${year} is your year to transform.`, `ஒரு வருஷம் முழுசா. ${year} உன் வருஷம்.`)}
          </h2>
          <p>
            {t(
              `Annual membership at the New Year offer price, for a limited period. That is about ₹${perDay} a day. Tea and vadai money.`,
              `New Year offer விலையில annual membership, கொஞ்ச நாள் மட்டும். ஒரு நாளைக்கு சுமார் ₹${perDay}. டீ, வடை காசு.`,
            )}
          </p>
          <WaLink className="btn btn-dark" text={t(
            `Hi Brutal Fitness, I want the ${year} New Year offer: annual membership at ${inr(price)}. Is it still open?`,
            `வணக்கம் Brutal Fitness, ${year} New Year offer annual membership ${inr(price)} வேணும். இன்னும் இருக்கா?`,
          )}>{t('Claim it on WhatsApp', 'WhatsApp-ல கேளு')}</WaLink>
        </div>
      </div>
    </section>
  );
}
