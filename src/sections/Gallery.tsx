import { useEffect, useRef, useState } from 'react';
import { useLang, type Pair } from '../i18n/lang';
import { Heading } from '../ui/bits';
import { Icon } from '../ui/Icon';

interface Station { id: string; w: number; h: number; name: Pair; line: Pair }

/** Real photos of the Brutal floor, in walking order. */
const STATIONS: Station[] = [
  { id: '08', w: 1500, h: 1125, name: ['Selector machines', 'Selector machines'], line: ['Pulldown, row, pec deck, leg extension, hips. Drop the pin and start the set.', 'Pulldown, row, pec deck, leg extension, hip. Pin போடு, set ஆரம்பி.'] },
  { id: '05', w: 1125, h: 1500, name: ['Power rack', 'Power rack'], line: ['Squat, bench, press, pull-up. The safety bars catch what you cannot.', 'Squat, bench, press, pull-up. உன்னால முடியலனா safety bar பிடிச்சுக்கும்.'] },
  { id: '02', w: 1125, h: 1500, name: ['45° leg press', '45° leg press'], line: ['Load it like you mean it. Your back stays on the pad.', 'தைரியமா plate ஏத்து. முதுகு pad-லயே இருக்கும்.'] },
  { id: '04', w: 1125, h: 1500, name: ['Smith machine and cables', 'Smith machine, cables'], line: ['One frame, a hundred exercises, with a bench that adjusts.', 'ஒரே frame, நூறு exercise. Bench-உம் adjust ஆகும்.'] },
  { id: '03', w: 1125, h: 1500, name: ['Standing multi flight', 'Standing multi flight'], line: ['Chest and shoulders from every angle, standing up.', 'நின்னுக்கிட்டே chest, shoulder எல்லா angle-லயும்.'] },
  { id: '07', w: 1125, h: 1500, name: ['Chest-supported row', 'Chest-supported row'], line: ['A thick back without punishing your lower back.', 'கீழ் முதுகுக்கு வலி இல்லாம முதுகு தடிக்கும்.'] },
  { id: '01', w: 1500, h: 1125, name: ['Cardio corner', 'Cardio corner'], line: ['Treadmills and spin bikes, in the AC.', 'AC-ல treadmill, spin bike.'] },
];

export function Gallery() {
  const { t } = useLang();
  const sec = useRef<HTMLElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);

  useEffect(() => {
    let view: import('../three/floor').FloorView | undefined, dead = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const live = new IntersectionObserver(([e]) => (e.isIntersecting ? view?.start() : view?.stop()));
    const near = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      try {
        const { FloorView } = await import('../three/floor');
        if (dead || !canvas.current || !rail.current) return;
        view = new FloorView(canvas.current, rail.current, { lite: innerWidth < 760, reduced });
        if (import.meta.env.DEV) (window as unknown as { floor: unknown }).floor = view;
        live.observe(sec.current!);
      } catch { /* no WebGL: the plain photos are already there */ }
    }, { rootMargin: '700px 0px' });
    near.observe(sec.current!);
    return () => { dead = true; near.disconnect(); live.disconnect(); view?.dispose(); };
  }, []);

  const step = () => {
    const r = rail.current!;
    const mid = r.scrollLeft + r.clientWidth / 2;
    let best = 0, gap = Infinity;
    [...r.children].forEach((c, i) => {
      const el = c as HTMLElement, d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid);
      if (d < gap) { gap = d; best = i; }
    });
    if (r.scrollLeft < 8) best = 0;
    if (r.scrollLeft > r.scrollWidth - r.clientWidth - 8) best = r.children.length - 1;
    setAt(best);
  };
  const go = (i: number) => {
    const r = rail.current!, el = r.children[Math.max(0, Math.min(STATIONS.length - 1, i))] as HTMLElement;
    r.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - r.clientWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  useEffect(() => {
    const d = box.current;
    if (!d) return;
    if (zoom !== null && !d.open) d.showModal();
    if (zoom === null && d.open) d.close();
  }, [zoom]);

  const drag = useRef({ x: 0, left: 0, on: false, moved: 0 });
  const z = zoom === null ? null : STATIONS[zoom];

  return (
    <section className="gallery" id="gallery" ref={sec} aria-labelledby="gallery-h">
      <div className="wrap gallery-top">
        <Heading id="gallery-h" sub={t('No stock photos. This is the real Brutal floor, on Babu Rao Street. Walk through it sideways.', 'Stock photo எதுவும் இல்ல. பாபு ராவ் தெருவுல இருக்க நிஜ Brutal gym. பக்கவாட்டுல நடந்து பாரு.')}>
          {t('Walk the floor', 'Gym-அ சுத்திப் பாரு')}
        </Heading>
        <div className="gallery-nav">
          <button type="button" className="icon-btn" aria-label={t('Previous photo', 'முந்தைய photo')} disabled={at === 0} onClick={() => go(at - 1)}><Icon name="left" size={24} /></button>
          <span aria-live="polite">{at + 1} / {STATIONS.length}</span>
          <button type="button" className="icon-btn" aria-label={t('Next photo', 'அடுத்த photo')} disabled={at === STATIONS.length - 1} onClick={() => go(at + 1)}><Icon name="right" size={24} /></button>
        </div>
      </div>

      <div className="rail-box">
        <ul className="rail" ref={rail} onScroll={step} tabIndex={0} aria-label={t('Gym photos', 'Gym photos')}
          onPointerDown={(e) => { if (e.pointerType === 'mouse') drag.current = { x: e.clientX, left: rail.current!.scrollLeft, on: true, moved: 0 }; }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d.on) return;
            d.moved = Math.max(d.moved, Math.abs(e.clientX - d.x));
            if (d.moved > 5) { rail.current!.dataset.drag = ''; rail.current!.scrollLeft = d.left - (e.clientX - d.x); }
          }}
          onPointerUp={() => { drag.current.on = false; if (rail.current) { delete rail.current.dataset.drag; } }}
          onPointerLeave={() => { drag.current.on = false; if (rail.current) { delete rail.current.dataset.drag; } }}
        >
          {STATIONS.map((s, i) => (
            <li key={s.id} className="station" style={{ ['--ar' as string]: s.w / s.h }}>
              <button type="button" className="station-pic" data-depth={`/img/floor/${s.id}-d.webp`} draggable={false}
                aria-label={`${t(s.name)}: ${t('open photo', 'photo திற')}`}
                onClick={() => { if (drag.current.moved < 6) setZoom(i); }}>
                <img src={`/img/floor/${s.id}.webp`} width={s.w} height={s.h} loading="lazy" decoding="async" draggable={false} alt={`${s.name[0]} at Brutal Fitness Unisex, Cuddalore`} />
                <span className="station-open"><Icon name="expand" size={18} /></span>
              </button>
              <div className="station-cap">
                <h3>{t(s.name)}</h3>
                <p>{t(s.line)}</p>
              </div>
            </li>
          ))}
        </ul>
        <canvas ref={canvas} className="rail-canvas" aria-hidden="true" />
      </div>

      <dialog ref={box} className="lightbox" onClose={() => setZoom(null)} onClick={(e) => { if (e.target === e.currentTarget) setZoom(null); }}
        onKeyDown={(e) => {
          if (zoom === null) return;
          if (e.key === 'ArrowRight') setZoom(Math.min(STATIONS.length - 1, zoom + 1));
          if (e.key === 'ArrowLeft') setZoom(Math.max(0, zoom - 1));
        }}>
        {z && zoom !== null && (
          <figure>
            <img src={`/img/floor/${z.id}.webp`} width={z.w} height={z.h} alt={`${z.name[0]} at Brutal Fitness Unisex, Cuddalore`} />
            <figcaption>
              <span><b>{t(z.name)}</b> {zoom + 1} / {STATIONS.length}</span>
              <span className="lightbox-nav">
                <button type="button" className="icon-btn" aria-label={t('Previous photo', 'முந்தைய photo')} disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}><Icon name="left" /></button>
                <button type="button" className="icon-btn" aria-label={t('Next photo', 'அடுத்த photo')} disabled={zoom === STATIONS.length - 1} onClick={() => setZoom(zoom + 1)}><Icon name="right" /></button>
                <button type="button" className="icon-btn" aria-label={t('Close', 'மூடு')} onClick={() => setZoom(null)}><Icon name="close" /></button>
              </span>
            </figcaption>
          </figure>
        )}
      </dialog>
    </section>
  );
}
