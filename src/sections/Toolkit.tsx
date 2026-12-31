import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type KeyboardEvent } from 'react';
import { useLang, type Pair } from '../i18n/lang';
import { Heading } from '../ui/bits';
import { land } from '../ui/open';
import { sound } from '../ui/sound';
import { dayKey, read, write } from '../ui/store';

interface Tool { id: string; name: Pair; note: Pair; view: ComponentType }

/** Order = position in the weight stack. Each tool loads only when it is picked. */
const TOOLS: Tool[] = [
  { id: 'body', name: ['Body report', 'Body report'], note: ['Calories, protein, BMI', 'Calorie, protein, BMI'], view: lazy(() => import('../tools/BodyReport')) },
  { id: 'food', name: ['Food counter', 'சாப்பாடு counter'], note: ['Idli to biryani', 'இட்லி முதல் பிரியாணி வரை'], view: lazy(() => import('../tools/FoodCounter')) },
  { id: 'plan', name: ['Workout planner', 'Workout planner'], note: ['Your week, set by set', 'வாரம் முழுக்க, set set-ஆ'], view: lazy(() => import('../tools/Planner')) },
  { id: 'muscle', name: ['Muscle map', 'Muscle map'], note: ['Tap a muscle, get exercises', 'Muscle தொடு, exercise பாரு'], view: lazy(() => import('../tools/MuscleMap')) },
  { id: 'bar', name: ['Load the bar', 'Bar-ல weight'], note: ['Plates and one-rep max', 'எந்த plate, max எவ்ளோ'], view: lazy(() => import('../tools/LoadTheBar')) },
  { id: 'fat', name: ['Body fat', 'Body fat'], note: ['All you need is a tape', 'Inch tape போதும்'], view: lazy(() => import('../tools/BodyFat')) },
  { id: 'timer', name: ['Gym timer', 'Gym timer'], note: ['Rest and HIIT', 'Rest, HIIT'], view: lazy(() => import('../tools/Timer')) },
  { id: 'log', name: ['My log', 'என் log'], note: ['Check-ins, weight, records', 'வந்த நாள், weight, record'], view: lazy(() => import('../tools/Log')) },
];

export function Toolkit() {
  const { t, lang } = useLang();
  const [on, setOn] = useState(0);
  const [ready, setReady] = useState(false);
  const sec = useRef<HTMLElement>(null);
  const stack = useRef<HTMLDivElement>(null);

  // links like /#tool-food open the right tool; /#checkin (a QR code at the door) also marks today
  useEffect(() => {
    const go = (first?: unknown) => {
      if (location.hash === '#checkin') {
        const today = dayKey(), seen = read<string[]>('visits', []);
        if (!seen.includes(today)) write('visits', [...seen, today]);
        history.replaceState(null, '', '#tool-log');
      }
      const i = TOOLS.findIndex((x) => location.hash === `#tool-${x.id}`);
      if (i < 0) return;
      setReady(true);
      setOn(i);
      const kit = sec.current!.querySelector('.kit')!;
      if (first === true) land(kit); else kit.scrollIntoView({ block: 'start' });
    };
    go(true);
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);

  // The first tool is fetched once the opening is over, or when the visitor comes near.
  // It has to be in place before someone jumps to a section below it, or the jump lands short.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setReady(true); io.disconnect(); } }, { rootMargin: '900px 0px' });
    io.observe(sec.current!);
    let id = 0;
    const soon = () => { id = window.setTimeout(() => setReady(true), 250); };
    addEventListener('bf:ui', soon, { once: true });
    return () => { io.disconnect(); clearTimeout(id); removeEventListener('bf:ui', soon); };
  }, []);

  // keep the picked slab in view on phones, without moving the page
  const picked = useRef(false);
  useEffect(() => {
    const centre = () => {
      const box = stack.current, b = box?.children[on] as HTMLElement | undefined;
      if (box && b && box.scrollWidth > box.clientWidth) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: picked.current ? 'smooth' : 'instant' });
    };
    centre();
    void document.fonts.ready.then(centre);
  }, [on, lang]);

  const pick = (i: number) => {
    if (i === on) return;
    picked.current = true;
    setOn(i);
    sound.play('clank', 0.5);
    history.replaceState(null, '', `#tool-${TOOLS[i].id}`);
  };
  const key = (e: KeyboardEvent) => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const i = (on + d + TOOLS.length) % TOOLS.length;
    pick(i);
    (stack.current?.children[i] as HTMLElement | undefined)?.focus();
  };

  const View = TOOLS[on].view;
  return (
    <section className="sec tools" id="tools" ref={sec} aria-labelledby="tools-h">
      <div className="wrap">
        <Heading id="tools-h" sub={t('Free for everyone, no sign-up. Move the pin, pick your tool. What you enter stays on your phone.', 'எல்லாருக்கும் free, sign-up வேணாம். Pin-அ மாத்து, tool எடு. நீ போடுற details உன் phone-லயே இருக்கும்.')}>
          {t('Know your numbers', 'உன் நம்பர் தெரிஞ்சுக்கோ')}
        </Heading>
        <div className="kit">
          <div className="stack" role="tablist" aria-label={t('Tools', 'Tools')} ref={stack} onKeyDown={key}>
            {TOOLS.map((x, i) => (
              <button key={x.id} type="button" role="tab" id={`tab-${x.id}`} aria-selected={i === on} aria-controls="kit-panel" tabIndex={i === on ? 0 : -1}
                className="slab" data-up={i <= on || undefined} onClick={() => pick(i)}>
                <b aria-hidden="true">{(i + 1) * 5}</b>
                <span>{t(x.name)}<small>{t(x.note)}</small></span>
                <i className="pin" aria-hidden="true" />
              </button>
            ))}
          </div>
          <div className="kit-panel" id="kit-panel" role="tabpanel" aria-labelledby={`tab-${TOOLS[on].id}`}>
            {ready ? <Suspense fallback={<div className="kit-wait" />}><View key={TOOLS[on].id} /></Suspense> : <div className="kit-wait" />}
          </div>
        </div>
      </div>
    </section>
  );
}
