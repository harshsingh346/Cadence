import { useEffect, useState } from 'react';
import { CadenceLogo } from './CadenceLogo';

interface PreloaderProps {
  durationMs?: number;
  onComplete?: () => void;
}

export function Preloader({ durationMs = 4000, onComplete }: PreloaderProps) {
  const [fadingOut, setFadingOut] = useState(false);
  const [mounted, setMounted] = useState(true);
  const isNoir =
    typeof window !== 'undefined' &&
    (document.documentElement.dataset.theme === 'noir-green' ||
      window.localStorage.getItem('cadence_theme_v1') === 'noir-green');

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
        style={{
          background: isNoir
            ? 'radial-gradient(ellipse 42% 38% at 74% 28%, rgba(22,163,74,0.34) 0%, transparent 62%), radial-gradient(ellipse 38% 34% at 26% 74%, rgba(16,185,129,0.22) 0%, transparent 66%), #000000'
            : 'radial-gradient(ellipse 62% 56% at 24% 20%, rgba(255,69,94,0.32) 0%, transparent 66%), radial-gradient(ellipse 58% 58% at 78% 74%, rgba(124,58,237,0.36) 0%, transparent 68%), radial-gradient(ellipse 46% 42% at 64% 26%, rgba(56,189,248,0.2) 0%, transparent 68%), #070512',
        }}
        aria-hidden="true"
      />

      {/* Expanding harmonic ripple rings */}
      <div className="relative flex items-center justify-center preloader-zoom-stage">
        <span
          className={`absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full border preloader-ring-1 ${
            isNoir ? 'border-[#4ADE80]/20' : 'border-white/[0.14]'
          }`}
          aria-hidden="true"
        />
        <span
          className={`absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full border preloader-ring-2 ${
            isNoir ? 'border-[#22C55E]/25' : 'border-[#D946EF]/[0.18]'
          }`}
          aria-hidden="true"
        />
        <div
          className="absolute w-40 h-40 sm:w-48 sm:h-48 rounded-full blur-[54px] opacity-70 pointer-events-none"
          style={{
            background: isNoir
              ? 'linear-gradient(135deg, #059669 0%, #22C55E 55%, #4ADE80 100%)'
              : 'linear-gradient(135deg, #FF455E 0%, #D946EF 50%, #38BDF8 100%)',
          }}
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
