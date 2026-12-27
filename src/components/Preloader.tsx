import { useEffect, useState } from 'react';
import { getActiveDocumentTheme } from '../utils/themes';
import { CadenceLogo } from './CadenceLogo';

interface PreloaderProps {
  durationMs?: number;
  onComplete?: () => void;
}

export function Preloader({ durationMs = 4000, onComplete }: PreloaderProps) {
  const [fadingOut, setFadingOut] = useState(false);
  const [mounted, setMounted] = useState(true);
  const themeDef = getActiveDocumentTheme();

  useEffect(() => {
    const fadeLeadMs = 800;
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, Math.max(0, durationMs - fadeLeadMs));

    const doneTimer = window.setTimeout(() => {
      setMounted(false);
      onComplete?.();
    }, durationMs);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [durationMs, onComplete]);

  if (!mounted) return null;

  return (
    <div
      data-testid="preloader-screen"
      data-phase={fadingOut ? 'fade-out' : 'zoom-in'}
      aria-label="Loading Cadence"
      role="status"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden preloader-root ${
        fadingOut ? 'preloader-fade-out pointer-events-none' : ''
      }`}
    >
      {/* Ambient glowing backdrop */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: themeDef.preloaderBg }}
        aria-hidden="true"
      />

      {/* Expanding harmonic ripple rings */}
      <div className="relative flex items-center justify-center preloader-zoom-stage">
        <span
          className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full border preloader-ring-1"
          style={{ borderColor: themeDef.preloaderRing1 }}
          aria-hidden="true"
        />
        <span
          className="absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full border preloader-ring-2"
          style={{ borderColor: themeDef.preloaderRing2 }}
          aria-hidden="true"
        />
        <div
          className="absolute w-40 h-40 sm:w-48 sm:h-48 rounded-full blur-[54px] opacity-70 pointer-events-none"
          style={{ background: themeDef.preloaderGlow }}
          aria-hidden="true"
        />

        {/* Glass crest + new Cadence logo */}
        <div className="relative z-10 flex flex-col items-center">
          <div className="relative p-3.5 rounded-[2.2rem] glass-card-strong shadow-[0_24px_80px_rgba(0,0,0,0.65)] preloader-logo-zoom">
            <CadenceLogo className="w-20 h-20 sm:w-24 sm:h-24" showFrame={true} />
          </div>

          <h1 className="mt-6 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white preloader-wordmark">
            Cadence
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-[#C8C4E0]/85 tracking-[0.22em] uppercase preloader-tagline">
            Sound in Glass
          </p>
        </div>
      </div>
    </div>
  );
}
