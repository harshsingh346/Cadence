import { useId } from 'react';

interface CadenceLogoProps {
  className?: string;
  showFrame?: boolean;
}

export function CadenceLogo({ className = 'w-9 h-9', showFrame = true }: CadenceLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `cadence-bg-${uid}`;
  const glowId = `cadence-glow-${uid}`;
  const arcId = `cadence-arc-${uid}`;
  const waveId = `cadence-wave-${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="12" y1="8" x2="108" y2="112" gradientUnits="userSpaceOnUse">
          <stop className="logo-bg-1" offset="0%" stopColor="#261645" />
          <stop className="logo-bg-2" offset="52%" stopColor="#161130" />
          <stop className="logo-bg-3" offset="100%" stopColor="#0E0B22" />
        </linearGradient>
        <radialGradient id={glowId} cx="32%" cy="22%" r="78%">
          <stop className="logo-glow-1" offset="0%" stopColor="#FF455E" stopOpacity="0.52" />
          <stop className="logo-glow-2" offset="48%" stopColor="#7C3AED" stopOpacity="0.22" />
          <stop className="logo-glow-3" offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={arcId} x1="24" y1="22" x2="96" y2="98" gradientUnits="userSpaceOnUse">
          <stop className="logo-arc-1" offset="0%" stopColor="#FF5F75" />
          <stop className="logo-arc-2" offset="48%" stopColor="#D946EF" />
          <stop className="logo-arc-3" offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        <linearGradient id={waveId} x1="40" y1="60" x2="98" y2="60" gradientUnits="userSpaceOnUse">
          <stop className="logo-wave-1" offset="0%" stopColor="#FFFFFF" />
          <stop className="logo-wave-2" offset="60%" stopColor="#FDE2E7" />
          <stop className="logo-wave-3" offset="100%" stopColor="#A5F3FC" />
        </linearGradient>
      </defs>

      {showFrame && (
        <>
          <rect x="4" y="4" width="112" height="112" rx="30" fill={`url(#${bgId})`} />
          <rect x="4" y="4" width="112" height="112" rx="30" fill={`url(#${glowId})`} />
          <rect
            x="4.75"
            y="4.75"
            width="110.5"
            height="110.5"
            rx="29.25"
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="1.5"
          />
        </>
      )}

      {/* Subtle inner vinyl groove ring */}
      <circle
        cx="60"
        cy="60"
        r="38"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="1.5"
      />

      {/* Stylized luminous "C" crescent ribbon */}
      <path
        d="M84.7 36.2A33.5 33.5 0 1 0 84.7 83.8"
        stroke={`url(#${arcId})`}
        strokeWidth="10.5"
        strokeLinecap="round"
      />

      {/* Harmonic crest highlight inside the C opening */}
      <path
        d="M44 60H50.5L56 44L64.5 76L71.5 52L76.5 60H88"
        stroke={`url(#${waveId})`}
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Bright orbital harmonic dot */}
      <circle className="logo-dot" cx="94" cy="46" r="3.8" fill="#38BDF8" />
    </svg>
  );
}
