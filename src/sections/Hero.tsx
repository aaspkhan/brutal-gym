import { useEffect, useRef, useState } from 'react';
import { SITE } from '../config/site';
import { useLang } from '../i18n/lang';
import { WaLink } from '../ui/bits';
import { Icon } from '../ui/Icon';
import { buzz, sound } from '../ui/sound';
import type { WolfStage } from '../three/stage';

type Phase = 'wait' | 'intro' | 'live' | 'flat';
const REPLAY = 'bf:replay';
/** Footer button: go back to the top and run the opening again. */
export const replayIntro = () => dispatchEvent(new Event(REPLAY));

export function Hero() {
  const { t } = useLang();
  const canvas = useRef<HTMLCanvasElement>(null);
  const hero = useRef<HTMLElement>(null);
  const slot = useRef<HTMLButtonElement>(null);
  const stage = useRef<WolfStage | null>(null);
  const [phase, setPhase] = useState<Phase>('wait');

  useEffect(() => {
    const html = document.documentElement;
    const c = canvas.current!, h = hero.current!, s = slot.current!;
    const mode = html.dataset.intro ?? 'none';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stop: (() => void)[] = [];
    let dead = false, guard = 0;
    stop.push(() => clearTimeout(guard));

    const showUi = () => { clearTimeout(guard); html.classList.remove('intro'); html.classList.add('ui'); dispatchEvent(new Event('bf:ui')); };
    const uncover = () => {
      const cover = document.getElementById('intro');
      if (!cover) return Promise.resolve();
      cover.classList.add('shut');                       // the still eyes blink closed, the 3D ones open
      return new Promise<void>((ok) => setTimeout(() => { cover.classList.add('gone'); ok(); setTimeout(() => cover.remove(), 500); }, 150));
    };
    const flat = () => {
      setPhase('flat');
      html.classList.add('flat');
      void uncover().then(showUi);
    };

    (async () => {
      try {
        const { WolfStage } = await import('../three/stage');
        if (dead) return;
        const lite = innerWidth < 760 || (navigator.hardwareConcurrency ?? 8) <= 4;
        const st = new WolfStage({
          canvas: c, lite, reduced,
          onUi: () => { showUi(); setPhase('live'); },
          onImpact: (kind, v) => {
            sound.play(kind, v);
            if (kind !== 'flash') buzz(kind === 'letter' ? 18 : 45);
          },
        });
        stage.current = st;
        stop.push(() => st.dispose());
        await st.load();
        if (dead) return;
        html.classList.remove('late');

        const place = () => {
          const a = c.getBoundingClientRect(), b = s.getBoundingClientRect();
          st.setSlot({ cx: b.left - a.left + b.width / 2, cy: b.top - a.top + b.height / 2, size: b.width });
        };
        const ro = new ResizeObserver(() => { place(); st.resize(); });
        ro.observe(c);
        ro.observe(s);
        stop.push(() => ro.disconnect());
        place();
        st.resize();

        const run = async (from: number) => {
          setPhase('intro');
          html.classList.add('intro');
          html.classList.remove('ui');
          await uncover();
          st.play(from);
          // whatever happens to the animation, the page itself must open
          clearTimeout(guard);
          guard = window.setTimeout(() => { st.settle(); showUi(); setPhase('live'); }, 9500);
        };
        // on a slow connection the page opens without waiting (index.html): then the logo just appears, nothing is taken over
        const waiting = !!document.getElementById('intro');
        if (waiting && mode === 'full') await run(performance.now() > 7000 ? 2.05 : 0);
        else if (waiting && mode === 'short') await run(2.05);
        else { st.settle(); void uncover(); }
        try { sessionStorage.setItem('bf.seen', '1'); } catch { /* private mode */ }

        // draw only while the hero is on screen
        const io = new IntersectionObserver(([e]) => (e.isIntersecting ? st.start() : st.stop()));
        io.observe(h);
        stop.push(() => io.disconnect());

        const on = <K extends keyof WindowEventMap>(k: K, f: (e: WindowEventMap[K]) => void) => {
          addEventListener(k, f, { passive: true });
          stop.push(() => removeEventListener(k, f));
        };
        const scroll = () => st.setScroll((scrollY / (c.clientHeight * 0.92)) * (reduced ? 0 : 1));
        scroll();
        on('scroll', scroll);
        on('pointermove', (e) => {
          if (e.pointerType === 'mouse') st.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
        });
        // tilting an Android phone turns the logo; iPhones ask for permission, so there it simply drifts
        if (!('requestPermission' in (window.DeviceOrientationEvent ?? {}))) {
          let base: number | null = null;
          on('deviceorientation', (e) => {
            if (e.gamma === null || e.beta === null) return;
            base ??= e.beta;
            st.setPointer(e.gamma / 28, (e.beta - base) / 28);
          });
        }
        const replay = () => { scrollTo({ top: 0, behavior: 'instant' }); st.start(); void run(0); };
        addEventListener(REPLAY, replay);
        stop.push(() => removeEventListener(REPLAY, replay));
      } catch (err) {
        console.warn('3D intro is not available on this device, showing the still logo.', err);
        if (!dead) flat();
      }
    })();

    return () => { dead = true; stop.reverse().forEach((f) => f()); stage.current = null; };
  }, []);

  // Esc skips the opening
  useEffect(() => {
    if (phase !== 'intro') return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') stage.current?.skip(); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [phase]);

  const drag = useRef({ x: 0, moved: 0, down: false });

  return (
    <section className="hero" id="top" ref={hero}>
      <canvas ref={canvas} className="hero-canvas" aria-hidden="true" />
      <div className="hero-in">
        <button
          type="button" ref={slot} className="hero-wolf" aria-label={t('Brutal Fitness Unisex wolf logo. Tap to make it roar.', 'Brutal Fitness Unisex ஓநாய் logo. தொட்டா உறுமும்.')}
          onPointerDown={(e) => { drag.current = { x: e.clientX, moved: 0, down: true }; }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d.down) return;
            const dx = e.clientX - d.x;
            d.x = e.clientX;
            d.moved += Math.abs(dx);
            stage.current?.spin(dx);
          }}
          onPointerUp={() => { drag.current.down = false; }}
          onPointerCancel={() => { drag.current.down = false; }}
          onPointerLeave={() => { drag.current.down = false; }}
          onClick={() => { if (drag.current.moved < 12) stage.current?.roar(); }}
        >
          {phase === 'flat' && <img src="/img/logo.webp" alt="" width={900} height={900} />}
        </button>
        <div className="hero-text">
          <h1 className="h1">
            <span className="l1">{t('Walk in alone.', 'தனியா வா.')}</span>
            <span className="l2">{t('Leave with a pack.', 'படையா போ.')}</span>
          </h1>
          <p className="lead">
            {t(
              "Cuddalore's new unisex gym. Heavy-duty Aerofit machines, separate hours for ladies, and coaching by Jagan Varadharaj.",
              'கடலூரோட புது unisex gym. Aerofit machines, பெண்களுக்கு தனி நேரம், மாஸ்டர் ஜெகன் வரதராஜ் coaching.',
            )}
          </p>
          <div className="hero-cta">
            <WaLink text={t('Hi Brutal Fitness, I saw your website. I want to join the gym.', 'வணக்கம் Brutal Fitness, உங்க website பார்த்தேன். Gym-ல சேரணும்.')}>
              {t('Join on WhatsApp', 'WhatsApp-ல சேரு')}
            </WaLink>
            <a className="btn btn-ghost" href="#gallery"><span>{t('See the gym', 'Gym-அ பாரு')}</span></a>
          </div>
        </div>
      </div>

      {phase === 'intro' && (
        <div className="intro-ui">
          <button type="button" className="intro-sound" onClick={() => { sound.set(!sound.on); }}>
            <Icon name="sound" size={18} />{t('Tap for sound', 'Sound வேணுமா?')}
          </button>
          <button type="button" className="intro-skip" onClick={() => stage.current?.skip()}>{t('Skip', 'Skip')}</button>
        </div>
      )}
      <noscript><img className="hero-still" src="/img/logo.webp" alt={SITE.name} width={900} height={900} /></noscript>
    </section>
  );
}
