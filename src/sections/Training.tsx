import { useState } from 'react';
import { useLang, type Pair } from '../i18n/lang';
import { Heading, WaLink } from '../ui/bits';
import { Icon } from '../ui/Icon';
import { sound } from '../ui/sound';

interface Program { id: string; kg: string; name: Pair; line: Pair; points: Pair[]; ask: string }

const PROGRAMS: Program[] = [
  {
    id: 'strength', kg: '25', ask: 'strength training',
    name: ['Strength', 'Strength'],
    line: ['Rack, Smith machine, leg press. Learn the big lifts, then add weight every week.', 'Rack, Smith machine, leg press. முதல்ல form, அப்புறம் வாரா வாரம் weight ஏத்து.'],
    points: [['Squat, bench, deadlift, press', 'Squat, bench, deadlift, press'], ['Safety bars that catch a failed rep', 'Rep miss ஆனா safety bar பிடிச்சுக்கும்'], ['Track every record in the tools below', 'உன் record எல்லாம் கீழ இருக்க tools-ல']],
  },
  {
    id: 'loss', kg: '20', ask: 'weight loss',
    name: ['Weight loss', 'வெயிட் குறைக்க'],
    line: ['Cardio, weights and food, all three together. Any one alone is the slow road.', 'Cardio, weights, சாப்பாடு, மூணும் சேர்ந்து. ஒண்ணு மட்டும் பண்ணா லேட் ஆகும்.'],
    points: [['Keep the muscle, lose the fat', 'Muscle இருக்கும், fat போகும்'], ['Know your daily calorie number', 'ஒரு நாளைக்கு எவ்ளோ calorie-னு தெரிஞ்சுக்கோ'], ['Half a kilo a week is a win', 'வாரம் அரை கிலோ குறைஞ்சாலே ஜெயிப்பு']],
  },
  {
    id: 'gain', kg: '20', ask: 'weight gain',
    name: ['Weight gain', 'வெயிட் ஏத்த'],
    line: ['Skinny is not permanent. Lift heavy, eat more than you burn, sleep like it matters.', 'ஒல்லியா இருக்கறது நிரந்தரம் இல்ல. Heavy தூக்கு, நல்லா சாப்பிடு, நல்லா தூங்கு.'],
    points: [['Big lifts first, arms later', 'முதல்ல பெரிய lifts, அப்புறம் கை'], ['Protein from eggs, fish, dal, soya', 'முட்டை, மீன், பருப்பு, meal maker-ல protein'], ['Weigh in once a week', 'வாரம் ஒரு தடவை weight பாரு']],
  },
  {
    id: 'cardio', kg: '15', ask: 'cardio',
    name: ['Cardio', 'Cardio'],
    line: ['Treadmills and spin bikes in the AC. Cuddalore heat and rain are not excuses here.', 'AC-ல treadmill, spin bike. வெயில், மழை எதுவும் excuse இல்ல.'],
    points: [['Heart-rate zones for your age', 'உன் வயசுக்கு ஏத்த heart-rate zone'], ['HIIT timer on this site', 'இந்த site-லயே HIIT timer'], ['Good for sugar and BP control', 'Sugar, BP control-க்கு நல்லது']],
  },
  {
    id: 'pt', kg: '15', ask: 'personal training',
    name: ['Personal training', 'Personal training'],
    line: ['One to one. Your form, your pace, your plan, with someone counting the last rep.', 'One to one. உன் form, உன் வேகம், உன் plan. கடைசி rep எண்ண ஒருத்தர் பக்கத்துலயே.'],
    points: [['Best start for a first-timer', 'முதல் தடவை வர்றவங்களுக்கு best'], ['Good after a long break', 'ரொம்ப நாள் gap-க்கு அப்புறம் வந்தாலும் நல்லது'], ['Ask for your batch on WhatsApp', 'உன் batch-க்கு WhatsApp-ல கேளு']],
  },
  {
    id: 'diet', kg: '10', ask: 'a diet plan',
    name: ['Diet plan', 'Diet plan'],
    line: ['Idli, rice, fish curry: start from what is already on your plate, then fix the numbers.', 'இட்லி, சோறு, மீன் குழம்பு: நீ சாப்பிடுறதுல இருந்தே ஆரம்பி, அளவை மட்டும் சரி பண்ணு.'],
    points: [['Count Tamil food in the food tool', 'Food tool-ல நம்ம ஊரு சாப்பாடு count பண்ணு'], ['Send your day to the coach in one tap', 'ஒரே tap-ல coach-க்கு அனுப்பு'], ['Veg and non-veg both work', 'சைவம், அசைவம் ரெண்டும் ok']],
  },
  {
    id: 'cross', kg: '10', ask: 'cross training',
    name: ['Cross training', 'Cross training'],
    line: ['Short, hard circuits with sandbags, bars and your own bodyweight. Lungs first, talk later.', 'Sandbag, bar, bodyweight வெச்சு short, hard circuit. மூச்சு வாங்கும், பேச்சு அப்புறம்.'],
    points: [['Strength and stamina in one session', 'ஒரே session-ல strength, stamina'], ['No two days the same', 'தினமும் வேற வேற'], ['Scaled to your level', 'உன் level-க்கு ஏத்த மாதிரி']],
  },
  {
    id: 'contest', kg: '5', ask: 'contest prep',
    name: ['Contest prep', 'Contest prep'],
    line: ['For the stage. Team Brutal has already stood on the Mr. Cuddalore podium.', 'மேடைக்கு ஏற. Mr. Cuddalore podium-ல Team Brutal ஏற்கனவே நின்னாச்சு.'],
    points: [['Training, diet and peak week', 'Training, diet, peak week'], ['Posing practice', 'Posing practice'], ['Start months early, not weeks', 'மாசக்கணக்குல முன்னாடியே ஆரம்பி']],
  },
  {
    id: 'online', kg: '5', ask: 'online training',
    name: ['Online training', 'Online training'],
    line: ['Not in Cuddalore? Train with Team Brutal from wherever you are.', 'கடலூர்ல இல்லையா? எங்க இருந்தாலும் Team Brutal கூட train பண்ணு.'],
    points: [['Guidance over the phone', 'Phone-லயே guidance'], ['Send form videos on WhatsApp', 'Form video WhatsApp-ல அனுப்பு'], ['Works with a home set-up too', 'வீட்டுல set-up இருந்தாலும் ok']],
  },
];

/** Plate heights along the sleeve, biggest nearest the collar. */
const TALL = [100, 97, 97, 88, 88, 78, 78, 68, 68];

export function Training() {
  const { t } = useLang();
  const [on, setOn] = useState(0);
  const pick = (i: number) => { if (i !== on) sound.play('clank', 0.5); setOn(i); };
  return (
    <section className="sec training" id="training" aria-labelledby="training-h">
      <div className="wrap">
        <Heading id="training-h" sub={t('Nine ways to train here. Pull a plate off the bar to see what is behind it.', 'இங்க ஒன்பது விதமா train பண்ணலாம். ஒரு plate-அ இழு, உள்ள என்ன இருக்குனு பாரு.')}>
          {t('Pick your plate', 'உன் plate எது?')}
        </Heading>
        <div className="sleeve">
          <i className="sleeve-bar" aria-hidden="true" />
          <i className="sleeve-collar" aria-hidden="true" />
          {PROGRAMS.map((p, i) => (
            <article key={p.id} className="plate" data-on={i === on || undefined} style={{ ['--tall' as string]: `${TALL[i]}%` }}>
              <h3 className="plate-edge">
                <button type="button" aria-expanded={i === on} aria-controls={`p-${p.id}`} onClick={() => pick(i)}>
                  <span>{t(p.name)}</span>
                  <b aria-hidden="true">{p.kg}</b>
                </button>
              </h3>
              <div className="plate-face" id={`p-${p.id}`} inert={i !== on}>
                <div className="plate-in">
                  <svg className="plate-disc" viewBox="0 0 400 400" aria-hidden="true">
                    <defs><path id={`arc-${p.id}`} d="M200 200m-128 0a128 128 0 1 1 256 0a128 128 0 1 1-256 0" /></defs>
                    <circle cx="200" cy="200" r="196" className="d0" /><circle cx="200" cy="200" r="172" className="d1" />
                    <circle cx="200" cy="200" r="98" className="d2" /><circle cx="200" cy="200" r="58" className="d3" /><circle cx="200" cy="200" r="27" className="d4" />
                    <text><textPath href={`#arc-${p.id}`} startOffset="25%" textAnchor="middle">BRUTAL</textPath></text>
                    <text><textPath href={`#arc-${p.id}`} startOffset="75%" textAnchor="middle">{p.kg} KG</textPath></text>
                  </svg>
                  <div className="plate-copy">
                    <p className="plate-title" aria-hidden="true">{t(p.name)}</p>
                    <p className="plate-line">{t(p.line)}</p>
                    <ul>{p.points.map((x) => <li key={x[0]}><Icon name="check" size={16} />{t(x)}</li>)}</ul>
                    <WaLink className="btn btn-main btn-s" text={t(`Hi Brutal Fitness, I am interested in ${p.ask}. Please tell me more.`, `வணக்கம் Brutal Fitness, ${t(p.name)} பத்தி தெரிஞ்சுக்கணும்.`)}>{t('Ask about this', 'இதை பத்தி கேளு')}</WaLink>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
