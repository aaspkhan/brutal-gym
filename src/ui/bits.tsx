import { useEffect, useId, useRef, type ReactNode } from 'react';
import { wa } from '../config/site';
import { Icon } from './Icon';

/** Opens WhatsApp with the message already typed. */
export function WaLink({ text, children, className = 'btn btn-main', icon = true }: { text: string; children: ReactNode; className?: string; icon?: boolean }) {
  return (
    <a className={className} href={wa(text)} target="_blank" rel="noopener">
      {icon && <Icon name="whatsapp" size={20} />}
      <span>{children}</span>
    </a>
  );
}

/** Adds `in` once the element scrolls into view. */
export function useSeen<T extends HTMLElement>(margin = '0px 0px -18% 0px') {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); }
    }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return ref;
}

export function Heading({ children, sub, id }: { children: ReactNode; sub?: ReactNode; id?: string }) {
  const ref = useSeen<HTMLDivElement>();
  return (
    <div className="heading" ref={ref}>
      <h2 className="h2" id={id}><span>{children}</span></h2>
      {sub && <p className="lead">{sub}</p>}
    </div>
  );
}

/** One choice out of a few, as big tappable chips. */
export function Choice<T extends string | number>({ label, value, options, onChange, hint, compact }: {
  label: string; value: T | null; options: { id: T; text: string; note?: string }[]; onChange: (v: T) => void; hint?: string; compact?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className={'choice' + (compact ? ' choice-s' : '')}>
      <legend>{label}</legend>
      <div className="choice-row">
        {options.map((o) => (
          <label key={o.id} className="chip" data-on={value === o.id || undefined}>
            <input type="radio" name={name} checked={value === o.id} onChange={() => onChange(o.id)} />
            <span>{o.text}</span>
            {o.note && <small>{o.note}</small>}
          </label>
        ))}
      </div>
      {hint && <p className="hint">{hint}</p>}
    </fieldset>
  );
}

/** A slider shaped like a plate on a bar, with a number you can also type. */
export function Dial({ label, unit, value, min, max, step = 1, onChange }: {
  label: string; unit: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void;
}) {
  const id = useId();
  const clip = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  const tidy = (v: number) => Number(clip(v).toFixed(2));
  return (
    <div className="dial">
      <label htmlFor={id}>{label}</label>
      <div className="dial-num">
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => onChange(tidy(value - step))}><Icon name="minus" size={16} /></button>
        <input
          type="number" inputMode="decimal" aria-label={`${label} (${unit})`} min={min} max={max} step={step}
          key={value} defaultValue={value}
          onBlur={(e) => { const v = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(v)) onChange(tidy(v)); else e.target.value = String(value); }}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        />
        <span>{unit}</span>
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => onChange(tidy(value + step))}><Icon name="plus" size={16} /></button>
      </div>
      <input
        id={id} className="bar-range" type="range" min={min} max={max} step={step} value={value}
        style={{ ['--p' as string]: `${((value - min) / (max - min)) * 100}%` }}
        onChange={(e) => onChange(tidy(Number(e.target.value)))}
      />
    </div>
  );
}

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
