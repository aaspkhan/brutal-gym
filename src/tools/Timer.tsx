import { useMemo } from 'react';
import { useLang, type Pair } from '../i18n/lang';
import { Dial } from '../ui/bits';
import { Icon } from '../ui/Icon';
import { useStored } from '../ui/store';
import { mmss, useRunner, type Step } from './clock';

const REST = [30, 45, 60, 90, 120, 180];
const SETS: { id: string; name: Pair; work: number; rest: number; rounds: number }[] = [
  { id: 'tabata', name: ['Tabata', 'Tabata'], work: 20, rest: 10, rounds: 8 },
  { id: 'even', name: ['Half and half', 'பாதி பாதி'], work: 30, rest: 30, rounds: 10 },
  { id: 'fat', name: ['Fat burner', 'Fat burner'], work: 40, rest: 20, rounds: 10 },
];
const R = 132, LEN = 2 * Math.PI * R;

export default function Timer() {
  const { t } = useLang();
  const [cfg, setCfg] = useStored('timer', { mode: 'rest' as 'rest' | 'hiit', work: 30, rest: 30, rounds: 10, last: 90 });
  const run = useRunner();
  const up = (x: Partial<typeof cfg>) => setCfg((p) => ({ ...p, ...x }));

  const hiit = useMemo<Step[]>(() => {
    const out: Step[] = [{ kind: 'ready', secs: 5, round: 1 }];
    for (let i = 1; i <= cfg.rounds; i++) {
      out.push({ kind: 'work', secs: cfg.work, round: i });
      if (i < cfg.rounds) out.push({ kind: 'rest', secs: cfg.rest, round: i });
    }
    return out;
  }, [cfg.work, cfg.rest, cfg.rounds]);
  const total = hiit.reduce((a, s) => a + s.secs, 0) - 5;

  const active = run.state !== 'idle', { step } = run;
  const isRest = cfg.mode === 'rest';
  const part = active && step ? Math.min(1, run.left / step.secs) : 1;
  const last = cfg.last || 90;
  const rest = (secs: number) => { up({ last: secs }); run.begin([{ kind: 'rest', secs, round: 1 }]); };
  const [tap, tapWord] = run.state === 'run' ? [run.pause, t('Pause', 'நிறுத்து')] as const : run.state === 'pause' ? [run.resume, t('Carry on', 'தொடரு')] as const
    : [() => (isRest ? rest(last) : run.begin(hiit)), t('Start', 'ஆரம்பி')] as const;
  const word = run.state === 'done' ? t('Done', 'முடிஞ்சது') : run.state === 'pause' ? t('Paused', 'நிறுத்திருக்கு') : !active ? t('Tap to start', 'தொட்டா start')
    : isRest ? t('Rest', 'Rest') : step?.kind === 'work' ? t('Work', 'அடி') : step?.kind === 'rest' ? t('Rest', 'Rest') : t('Get ready', 'Ready ஆகு');

  return (
    <div className="tool tool-timer" data-kind={active ? (run.state === 'done' ? 'done' : isRest ? 'rest' : step?.kind) : undefined}>
      <div className="dialface">
        <svg viewBox="0 0 320 320" aria-hidden="true">
          <circle cx="160" cy="160" r="150" className="tf0" /><circle cx="160" cy="160" r={R} className="tf1" />
          <circle cx="160" cy="160" r={R} className="tf2" strokeDasharray={LEN} strokeDashoffset={LEN * (1 - part)} transform="rotate(-90 160 160)" />
          <circle cx="160" cy="160" r="108" className="tf3" />
        </svg>
        <div className="dialface-in" role="timer" aria-live="off">
          <p>{word}</p>
          <b>{active ? mmss(run.left) : mmss(isRest ? last : total)}</b>
          <span>{!isRest && (active && step ? t(`Round ${step.round} of ${cfg.rounds}`, `Round ${step.round} / ${cfg.rounds}`) : t(`${cfg.rounds} rounds`, `${cfg.rounds} rounds`))}</span>
        </div>
        <button type="button" className="dial-hit" aria-label={tapWord} onClick={tap} />
      </div>
      <div className="tool-in">
        <div className="seg" role="group" aria-label={t('Timer type', 'Timer வகை')}>
          <button type="button" aria-pressed={isRest} onClick={() => { run.stop(); up({ mode: 'rest' }); }}>{t('Rest between sets', 'Set நடுவுல rest')}</button>
          <button type="button" aria-pressed={!isRest} onClick={() => { run.stop(); up({ mode: 'hiit' }); }}>{t('HIIT rounds', 'HIIT rounds')}</button>
        </div>
        {isRest ? (
          <>
            <div className="rests">{REST.map((s) => <button key={s} type="button" aria-pressed={s === last} onClick={() => rest(s)}><b>{s < 60 ? s : s % 60 ? '1½' : s / 60}</b><small>{s < 60 ? t('seconds', 'second') : t(s === 60 ? 'minute' : 'minutes', 'நிமிஷம்')}</small></button>)}</div>
            <p className="hint">{t('Heavy strength sets: 2 to 3 minutes. Muscle: 60 to 90 seconds. Fat loss: 30 to 45 seconds.', 'Heavy strength: 2–3 நிமிஷம். Muscle: 60–90 second. Fat loss: 30–45 second.')}</p>
          </>
        ) : (
          <>
            <div className="choice-row">{SETS.map((s) => (
              <button key={s.id} type="button" className="chip" data-on={(cfg.work === s.work && cfg.rest === s.rest && cfg.rounds === s.rounds) || undefined} onClick={() => { run.stop(); up({ work: s.work, rest: s.rest, rounds: s.rounds }); }}>
                <span>{t(s.name)}</span><small>{s.work}/{s.rest} × {s.rounds}</small>
              </button>
            ))}</div>
            <Dial label={t('Work', 'அடி')} unit={t('sec', 'sec')} value={cfg.work} min={10} max={120} step={5} onChange={(v) => { run.stop(); up({ work: v }); }} />
            <Dial label={t('Rest', 'Rest')} unit={t('sec', 'sec')} value={cfg.rest} min={5} max={120} step={5} onChange={(v) => { run.stop(); up({ rest: v }); }} />
            <Dial label={t('Rounds', 'Rounds')} unit="×" value={cfg.rounds} min={2} max={30} onChange={(v) => { run.stop(); up({ rounds: v }); }} />
          </>
        )}
        <div className="row">
          {run.state === 'run' && <button type="button" className="btn btn-main" onClick={run.pause}><Icon name="pause" size={18} /><span>{t('Pause', 'நிறுத்து')}</span></button>}
          {run.state === 'pause' && <button type="button" className="btn btn-main" onClick={run.resume}><Icon name="play" size={18} /><span>{t('Carry on', 'தொடரு')}</span></button>}
          {!isRest && (run.state === 'idle' || run.state === 'done') && <button type="button" className="btn btn-main" onClick={() => run.begin(hiit)}><Icon name="play" size={18} /><span>{t('Start', 'ஆரம்பி')}</span></button>}
          {active && isRest && run.state !== 'done' && <button type="button" className="btn btn-ghost" onClick={() => run.add(15)}><span>+15 s</span></button>}
          {active && <button type="button" className="btn btn-ghost" onClick={run.stop}><span>{run.state === 'done' ? t('Reset', 'Reset') : t('Stop', 'முடி')}</span></button>}
        </div>
        <p className="hint">{t('It beeps and vibrates, and keeps the screen awake while it runs.', 'Beep அடிக்கும், vibrate ஆகும், ஓடும்போது screen off ஆகாது.')}</p>
      </div>
    </div>
  );
}
