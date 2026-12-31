import { clock12, BATCHES, inr, SITE } from '../config/site';
import { useLang, type Pair } from '../i18n/lang';
import { Heading } from '../ui/bits';
import { Icon } from '../ui/Icon';

const ladies = BATCHES.find((b) => b.who === 'ladies')!;
const L = `${clock12(ladies.from)} – ${clock12(ladies.to)}`;

export const QA: { q: Pair; a: Pair }[] = [
  {
    q: ['I have never been to a gym. Will I manage?', 'Gym-க்கு போனதே இல்ல. என்னால முடியுமா?'],
    a: ['Yes. Say it is your first time when you message us. The workout planner on this page has a beginner level, so you can see what day one looks like before you come.', 'முடியும். Message பண்ணும்போது முதல் தடவைனு சொல்லு. இந்த page-ல இருக்க workout planner-ல beginner level இருக்கு, முதல் நாள் எப்படி இருக்கும்னு முன்னாடியே பாரு.'],
  },
  {
    q: ['Is there a separate time for ladies?', 'பெண்களுக்கு தனி நேரம் இருக்கா?'],
    a: [`Yes. The ladies batch is ${L}, Monday to Saturday.`, `இருக்கு. திங்கள் முதல் சனி வரை ${L} பெண்கள் batch.`],
  },
  {
    q: ['What does membership cost?', 'Fees எவ்ளோ?'],
    a: [`The New Year offer is ${inr(SITE.offer.price)} for a full year, for a limited period. For monthly and other plans, ask on WhatsApp.`, `New Year offer-ல ஒரு வருஷத்துக்கு ${inr(SITE.offer.price)}, கொஞ்ச நாள் மட்டும். Monthly, மத்த plans-க்கு WhatsApp-ல கேளு.`],
  },
  {
    q: ['Can I pay with Google Pay?', 'Google Pay ok-வா?'],
    a: ['Yes, Google Pay is accepted.', 'Ok, Google Pay பண்ணலாம்.'],
  },
  {
    q: ['Can I train online?', 'Online-ல train பண்ணலாமா?'],
    a: ['Yes. Online training is available, for general fitness and for contest prep.', 'பண்ணலாம். General fitness-க்கும் contest prep-க்கும் online training இருக்கு.'],
  },
  {
    q: ['What should I bring?', 'என்ன எடுத்துட்டு வரணும்?'],
    a: ['Clean shoes for indoors, a towel and a water bottle. Eat something light an hour before.', 'உள்ள போட clean shoes, towel, water bottle. ஒரு மணி நேரம் முன்னாடி லேசா சாப்பிடு.'],
  },
  {
    q: ['Are the calculators on this page accurate?', 'இந்த calculator எல்லாம் சரியா இருக்குமா?'],
    a: ['They use standard formulas and Indian BMI cut-offs, so they are good estimates. If you are pregnant, under 18, or have sugar, BP or heart trouble, talk to a doctor first.', 'Standard formula, இந்திய BMI அளவுகள் வெச்சு போடுது, அதனால நல்ல estimate. கர்ப்பமா இருந்தா, 18-க்கு கீழ இருந்தா, sugar, BP, heart problem இருந்தா முதல்ல doctor-அ பாரு.'],
  },
];

export function Faq() {
  const { t } = useLang();
  return (
    <section className="sec faq" aria-labelledby="faq-h">
      <div className="wrap faq-in">
        <Heading id="faq-h">{t('Before you come', 'வர்றதுக்கு முன்னாடி')}</Heading>
        <div className="qa">
          {QA.map((x) => (
            <details key={x.q[0]} name="faq">
              <summary>{t(x.q)}<Icon name="plus" size={22} /></summary>
              <p>{t(x.a)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
