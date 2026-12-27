import { useState } from 'react';
import type { Track } from '../types/music';

interface ArtworkProps {
  coverArt?: string;
  palette: [string, string, string];
  pattern: Track['coverPattern'];
  alt: string;
  className?: string;
  rounded?: string;
}

export function Artwork({
  coverArt,
  palette,
  pattern,
  alt,
  className = 'w-12 h-12',
  rounded = 'rounded-xl',
}: ArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (coverArt && !imgFailed) {
    return (
      <img
        src={coverArt}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${className} ${rounded} object-cover shrink-0 bg-[#1B1736]`}
      />
    );
  }

  const [c1, c2, c3] = palette;
  const uid = `art-${pattern}-${c1.slice(1)}-${c2.slice(1)}`;

  return (
    <div
      className={`cadence-generated-artwork ${className} ${rounded} relative overflow-hidden shrink-0`}
      style={{
        background: `linear-gradient(135deg, ${c3} 0%, ${c2} 58%, ${c1} 100%)`,
      }}
      role="img"
      aria-label={alt}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full absolute inset-0"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`${uid}-rad`} cx="30%" cy="25%" r="75%">
            <stop offset="0%" stopColor={c1} stopOpacity="0.88" />
            <stop offset="55%" stopColor={c2} stopOpacity="0.35" />
            <stop offset="100%" stopColor={c3} stopOpacity="0.1" />
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill={`url(#${uid}-rad)`} />

        {pattern === 'prism' && (
          <>
            <circle cx="88" cy="30" r="38" fill={c1} opacity="0.32" />
            <polygon points="18,108 62,18 106,108" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" />
            <polygon points="34,108 62,48 90,108" fill="rgba(255,255,255,0.14)" />
          </>
        )}

        {pattern === 'waves' && (
          <>
            <path d="M-10 74 Q 25 46, 60 72 T 130 66 L 130 130 L -10 130 Z" fill="rgba(255,255,255,0.16)" />
            <path d="M-10 88 Q 30 62, 68 86 T 130 82 L 130 130 L -10 130 Z" fill="rgba(255,255,255,0.22)" />
            <circle cx="84" cy="32" r="14" fill="rgba(255,255,255,0.28)" />
          </>
        )}

        {pattern === 'horizon' && (
          <>
            <circle cx="60" cy="64" r="28" fill="rgba(255,245,220,0.45)" />
            <rect x="0" y="68" width="120" height="52" fill={c3} opacity="0.65" />
            <line x1="18" y1="80" x2="102" y2="80" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
            <line x1="30" y1="90" x2="90" y2="90" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          </>
        )}

        {pattern === 'vinyl' && (
          <>
            <circle cx="60" cy="60" r="44" fill="rgba(10,10,20,0.68)" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
            <circle cx="60" cy="60" r="32" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
            <circle cx="60" cy="60" r="18" fill={c1} opacity="0.88" />
            <circle cx="60" cy="60" r="5" fill={c3} />
          </>
        )}

        {pattern === 'orbit' && (
          <>
            <ellipse cx="60" cy="60" rx="46" ry="18" transform="rotate(-24 60 60)" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
            <ellipse cx="60" cy="60" rx="34" ry="12" transform="rotate(28 60 60)" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
            <circle cx="60" cy="60" r="14" fill="rgba(255,255,255,0.24)" />
          </>
        )}

        {pattern === 'prism-lines' && (
          <>
            <line x1="0" y1="26" x2="120" y2="10" stroke="rgba(255,255,255,0.22)" strokeWidth="3" />
            <line x1="0" y1="54" x2="120" y2="38" stroke="rgba(255,255,255,0.34)" strokeWidth="5" />
            <line x1="0" y1="84" x2="120" y2="68" stroke="rgba(255,255,255,0.18)" strokeWidth="2.5" />
            <circle cx="34" cy="84" r="22" fill={c1} opacity="0.4" />
          </>
        )}

        {pattern === 'echo' && (
          <>
            <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="2" />
            <circle cx="60" cy="60" r="32" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
            <circle cx="60" cy="60" r="18" fill="none" stroke="rgba(255,255,255,0.44)" strokeWidth="2.5" />
            <circle cx="60" cy="60" r="6" fill="rgba(255,255,255,0.72)" />
          </>
        )}

        {pattern === 'eclipse' && (
          <>
            <circle cx="60" cy="58" r="30" fill="rgba(255,255,255,0.34)" />
            <circle cx="68" cy="54" r="27" fill={c3} opacity="0.88" />
            <path d="M0 98 Q 60 80 120 100 L 120 120 L 0 120 Z" fill="rgba(255,255,255,0.12)" />
          </>
        )}
      </svg>
    </div>
  );
}
