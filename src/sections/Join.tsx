import { useState } from 'react';
import { BATCHES, clock12, inr, SITE, wa } from '../config/site';
import { useLang, type Pair } from '../i18n/lang';
import { Choice, Heading } from '../ui/bits';
import { Icon } from '../ui/Icon';

const GOALS: { id: string; name: Pair }[] = [
  { id: 'loss', name: ['Lose weight', 'வெயிட் குறைக்க'] },
  { id: 'gain', name: ['Gain weight', 'வெயிட் ஏத்த'] },
  { id: 'muscle', name: ['Build muscle', 'Muscle ஏத்த'] },
  { id: 'fit', name: ['Stay fit', 'Fit-ஆ இருக்க'] },
  { id: 'stage', name: ['Contest prep', 'Contest prep'] },
  { id: 'online', name: ['Online training', 'Online training'] },
];
const STARTS: { id: string; name: Pair }[] = [
  { id: 'today', name: ['Today', 'இன்னைக்கே'] },
  { id: 'week', name: ['This week', 'இந்த வாரம்'] },
  { id: 'month', name: ['This month', 'இந்த மாசம்'] },
  { id: 'look', name: ['Just asking', 'சும்மா கேக்குறேன்'] },
];

export function Join() {
  const { t } = useLang();
  const [name, setName] = useState('');
  const [goal, setGoal] = useState<string | null>(null);
  const [batch, setBatch] = useState<string | null>(null);
  const [start, setStart] = useState<string | null>(null);

  const slots = BATCHES.map((b) => ({
    id: b.id as string,
    text: b.who === 'ladies' ? t('Ladies', 'பெண்கள்') : b.from < 12 ? t('Gents, morning', 'ஆண்கள், காலை') : t('Gents, evening', 'ஆண்கள், மாலை'),
    note: `${clock12(b.from)} – ${clock12(b.to)}`,
  }));
  const pick = (list: { id: string; name: Pair }[], id: string | null) => { const x = list.find((i) => i.id === id); return x && t(x.name); };
  const slot = slots.find((s) => s.id === batch);

  const lines: [string, string | undefined][] = [
    [t('Name', 'பெயர்'), name.trim() || undefined],
    [t('Goal', 'Goal'), pick(GOALS, goal)],
    [t('Batch', 'Batch'), slot && `${slot.text} (${slot.note})`],
    [t('Start', 'ஆரம்பம்'), pick(STARTS, start)],
  ];
  const filled = lines.filter((l): l is [string, string] => !!l[1]);
  const hello = t('Hi Brutal Fitness! I want to join the pack.', 'வணக்கம் Brutal Fitness! நான் pack-ல சேரணும்.');
  const ask = SITE.offer.active
    ? t(`Please tell me about the ${inr(SITE.offer.price)} annual offer and other plans.`, `${inr(SITE.offer.price)} annual offer பத்தியும் மத்த plans பத்தியும் சொல்லுங்க.`)
    : t('Please tell me about your plans.', 'உங்க plans பத்தி சொல்லுங்க.');
  const message = [hello, '', ...filled.map(([k, v]) => `*${k}:* ${v}`), ...(filled.length ? [''] : []), ask].join('\n');

  return (
    <section className="sec join" id="join" aria-labelledby="join-h">
      <div className="wrap">
        <Heading id="join-h" sub={t('Four taps and your message is ready. It goes straight to the gym on WhatsApp, nothing is stored here.', 'நாலு tap, message ready. நேரா gym-ஓட WhatsApp-க்கு போகும், இங்க எதுவும் save ஆகாது.')}>{t('Join the pack', 'Pack-ல சேரு')}</Heading>
        <div className="join-grid">
          <form onSubmit={(e) => { e.preventDefault(); window.open(wa(message), '_blank', 'noopener'); }}>
            <label className="field">
              <span>{t('Your name', 'உன் பெயர்')}</span>
              <input type="text" value={name} maxLength={40} autoComplete="given-name" placeholder={t('What should we call you?', 'உன்னை எப்படி கூப்பிடணும்?')} onChange={(e) => setName(e.target.value)} />
            </label>
            <Choice label={t('What do you want?', 'என்ன வேணும்?')} value={goal} onChange={setGoal} options={GOALS.map((g) => ({ id: g.id, text: t(g.name) }))} />
            <Choice label={t('Which batch?', 'எந்த batch?')} value={batch} onChange={setBatch} options={slots} />
            <Choice label={t('When do you start?', 'எப்போ ஆரம்பிக்கிற?')} value={start} onChange={setStart} options={STARTS.map((s) => ({ id: s.id, text: t(s.name) }))} />
          </form>
          <div className="phone">
            <div className="phone-top"><img src="/img/wolf-mark.webp" width={40} height={40} alt="" loading="lazy" /><p><b>{SITE.brand}</b><span>{SITE.phones[0].text}</span></p></div>
            <div className="phone-chat">
              <div className="bubble" aria-live="polite">
                <p>{hello}</p>
                {filled.length > 0 && <p>{filled.map(([k, v]) => <span key={k}><b>{k}:</b> {v}<br /></span>)}</p>}
                <p>{ask}</p>
              </div>
            </div>
            <a className="btn btn-wa" href={wa(message)} target="_blank" rel="noopener"><Icon name="whatsapp" size={22} /><span>{t('Send on WhatsApp', 'WhatsApp-ல அனுப்பு')}</span></a>
          </div>
        </div>
      </div>
    </section>
  );
}
