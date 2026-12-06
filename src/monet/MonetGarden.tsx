import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { ArrowLeft, MoveRight, Pause, Play } from 'lucide-react';
import { gameAsset } from '@/lib/gameAssets';
import { t } from '@/lib/standingLanguage';
import { mountPondScene, pondClockStep, pondDayMinutes, pondStartMinute, type PondView } from './createPondScene';
import './garden.css';

const poster = gameAsset('/artworks/monet-garden/preview.webp');
type Phase = 'loading' | 'ready' | 'error';

function describeTime(minute: number) {
  const hour = Math.floor(minute / 60);
  const clock = `${String(hour).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
  if (hour < 4 || hour >= 21) return { clock, period: t('夜晚', 'Night') };
  if (hour < 10) return { clock, period: t('清晨', 'Morning') };
  if (hour < 16) return { clock, period: t('午后', 'Afternoon') };
  return { clock, period: t('黄昏', 'Dusk') };
}

function Pond({ onLeave, touched }: { onLeave: (touched: boolean) => void; touched: RefObject<boolean> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof mountPondScene> | null>(null);
  const finger = useRef<{ id: number; x: number; y: number; distance: number; rotated: boolean } | null>(null);
  const [view, setView] = useState<PondView>(0);
  const [phase, setPhase] = useState<Phase>('loading');
  const [attempt, setAttempt] = useState(0);
  const [minute, setMinute] = useState(pondStartMinute);
  const [playing, setPlaying] = useState(false);
  const { clock, period } = describeTime(minute);
  const playbackLabel = playing ? t('暂停时间', 'Pause time') : t('继续时间', 'Resume time');

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    try {
      scene.current = mountPondScene(node, {
        onReady: () => setPhase('ready'),
        onError: () => setPhase('error'),
        onTime: setMinute,
        onPlaying: setPlaying,
      });
    } catch {
      setPhase('error');
    }
    return () => {
      scene.current?.dispose();
      scene.current = null;
      finger.current = null;
    };
  }, [attempt]);

  function touchWater(x: number, y: number) {
    if (scene.current?.ripple(x, y)) touched.current = true;
  }

  function drag(event: PointerEvent<HTMLCanvasElement>) {
    const active = finger.current;
    if (!active || active.id !== event.pointerId) return;
    const dx = event.clientX - active.x;
    const dy = event.clientY - active.y;
    active.x = event.clientX;
    active.y = event.clientY;
    active.distance += Math.hypot(dx, dy);
    if (active.distance < 6) return;
    scene.current?.look(active.rotated ? dy : dx, active.rotated ? -dx : dy);
  }

  return <section className="monet-pond" data-phase={phase} aria-label={t('吉维尼的睡莲池', 'The Lily Pond at Giverny')}>
    <img className="monet-pond-poster" src={poster} alt="" />
    <canvas ref={canvas} key={attempt} className="monet-pond-canvas" tabIndex={phase === 'ready' ? 0 : -1}
      aria-hidden={phase !== 'ready'} aria-label={t('按方向键环顾，按空格拨动水面', 'Use arrow keys to look and Space to ripple the water')}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        const rotated = getComputedStyle(event.currentTarget.parentElement!).rotate !== 'none';
        finger.current = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0, rotated };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={drag}
      onPointerUp={event => {
        const active = finger.current;
        if (!active || active.id !== event.pointerId) return;
        finger.current = null;
        if (active.distance >= 6) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        touchWater(active.rotated ? y : x, active.rotated ? 1 - x : y);
      }}
      onLostPointerCapture={() => { finger.current = null; }}
      onKeyDown={event => {
        const directions: Record<string, [number, number]> = {
          ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 15], ArrowDown: [0, -15],
        };
        if (event.key === ' ' || event.key === 'Enter') {
          event.preventDefault();
          if (!event.repeat) touchWater(.5, .57);
        } else if (Object.hasOwn(directions, event.key)) {
          event.preventDefault();
          scene.current?.look(...directions[event.key]);
        }
      }} />

    <header className="monet-pond-header">
      <button type="button" className="monet-pond-return" onClick={() => onLeave(touched.current)}>
        <ArrowLeft size={17} aria-hidden="true" />{t('返回对话', 'Back to conversation')}
      </button>
      {phase === 'ready' && <div className="monet-pond-clock" role="group" aria-label={t('池塘时间', 'Pond time')}>
        <button type="button" className="monet-pond-play" aria-label={playbackLabel} title={playbackLabel}
          onClick={() => scene.current?.setPlaying(!playing)}>
          {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
        </button>
        <div className="monet-pond-clock-track">
          <div className="monet-pond-clock-readout">
            <span>{period}</span><time dateTime={clock}>{clock}</time>
          </div>
          <input type="range" min={0} max={pondDayMinutes - pondClockStep} step={pondClockStep} value={minute}
            aria-label={t('调整时刻', 'Change time of day')} aria-valuetext={`${period} ${clock}`}
            onChange={event => {
              const next = event.currentTarget.valueAsNumber;
              setMinute(next);
              scene.current?.seek(next);
            }} />
        </div>
      </div>}
    </header>
    <div className="monet-pond-footer">
      <div className="monet-pond-copy">
        {phase === 'ready' && <p>{t('拖动 360° 环顾 · 轻点水面', 'Drag to look around 360° · Tap the water')}</p>}
        {phase === 'loading' && <p role="status">{t('正在来到池边…', 'Arriving at the pond…')}</p>}
        {phase === 'error' && <p role="status">{t('池塘场景暂时打不开。', 'The pond couldn’t load.')}</p>}
      </div>
      {phase === 'ready' && <button type="button" className="monet-pond-move" onClick={() => {
        const next = view === 0 ? 1 : 0;
        setView(next);
        scene.current?.move(next);
        canvas.current?.focus({ preventScroll: true });
      }}>
        {view === 0 ? t('走到老树下', 'Walk to the old tree') : t('回到池边', 'Back to the bank')}
        <MoveRight size={18} aria-hidden="true" />
      </button>}
      {phase === 'error' && <button type="button" className="monet-pond-move" onClick={() => {
        setView(0);
        setPhase('loading');
        setAttempt(value => value + 1);
      }}>{t('重新加载', 'Reload scene')}</button>}
    </div>
  </section>;
}

export function MonetGarden({ onLeave }: { onLeave?: (touched: boolean) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touched = useRef(false);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  function leave(rippled: boolean) {
    dialog.current?.close();
    if (onLeave) onLeave(rippled);
    else window.location.assign(import.meta.env.BASE_URL + t('?lang=zh', ''));
  }

  if (!onLeave) return <Pond onLeave={leave} touched={touched} />;
  return <dialog ref={dialog} className="monet-garden" aria-label={t('吉维尼的睡莲池', 'The Lily Pond at Giverny')}
    onCancel={event => {
      event.preventDefault();
      leave(touched.current);
    }}>
    <Pond onLeave={leave} touched={touched} />
  </dialog>;
}
