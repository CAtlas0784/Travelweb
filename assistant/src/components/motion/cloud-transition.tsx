'use client';

/**
 * Cloud fly-through transition.
 *
 * When the user zooms into a place on the chart, soft cloud layers sweep
 * across the screen; the destination page loads behind them; then the
 * clouds drift away and fade. Pure CSS animations (transform + opacity)
 * over three blurred SVG layers — cheap enough for weak machines, and
 * skipped entirely under prefers-reduced-motion.
 */

import * as React from 'react';

interface CloudsContextValue {
  flyThrough: () => void;
}

const CloudsContext = React.createContext<CloudsContextValue>({ flyThrough: () => {} });

type Phase = 'idle' | 'active' | 'fading';

export function CloudProvider({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = React.useState<Phase>('idle');
  const timers = React.useRef<number[]>([]);

  const flyThrough = React.useCallback(() => {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    timers.current.forEach((t) => window.clearTimeout(t));
    setPhase('active');
    timers.current = [
      window.setTimeout(() => setPhase('fading'), 900),
      window.setTimeout(() => setPhase('idle'), 1700),
    ];
  }, []);

  React.useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  return (
    <CloudsContext.Provider value={{ flyThrough }}>
      {children}
      {phase !== 'idle' && <CloudOverlay fading={phase === 'fading'} />}
    </CloudsContext.Provider>
  );
}

export function useClouds(): CloudsContextValue {
  return React.useContext(CloudsContext);
}

function CloudOverlay({ fading }: { fading: boolean }) {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
      style={{ opacity: fading ? 0 : 1, transition: 'opacity .55s ease .12s' }}
      aria-hidden
    >
      {/* ascending sky behind the clouds */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(180deg, #bfe3f2 0%, #9ed2ec 55%, #cfe8f2 100%)',
          animation: 'clouds-sky .9s cubic-bezier(.3,.6,.4,1) both',
        }}
      />
      {[
        { cls: 'cloud-layer cl-1', seed: 0, y: '18%', scale: 1.15 },
        { cls: 'cloud-layer cl-2', seed: 40, y: '52%', scale: 1.5 },
        { cls: 'cloud-layer cl-3', seed: 90, y: '-6%', scale: 1.9 },
      ].map((layer) => (
        <div key={layer.cls} className={layer.cls} style={{ top: layer.y }}>
          <CloudBand scale={layer.scale} seed={layer.seed} />
        </div>
      ))}
    </div>
  );
}

function CloudBand({ scale, seed }: { scale: number; seed: number }) {
  const width = 1600 * scale;
  const height = 500 * scale;
  const blobs = [0.18, 0.36, 0.52, 0.66, 0.8, 0.92].map((t, i) => ({
    cx: width * t + ((seed * 37 * (i + 1)) % 90),
    cy: height * (0.42 + 0.18 * Math.sin(seed + i * 1.7)),
    rx: (120 + ((seed * 13 + i * 47) % 110)) * scale * 0.8,
    ry: (55 + ((seed * 7 + i * 31) % 45)) * scale * 0.8,
  }));
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <filter id={`cloud-soft-${seed}`} x="-30%" y="-60%" width="160%" height="220%">
          <feGaussianBlur stdDeviation={14 * scale} />
        </filter>
      </defs>
      <g filter={`url(#cloud-soft-${seed})`} fill="#ffffff" opacity="0.92">
        {blobs.map((b, i) => (
          <ellipse key={i} cx={b.cx} cy={b.cy} rx={b.rx} ry={b.ry} />
        ))}
      </g>
    </svg>
  );
}
