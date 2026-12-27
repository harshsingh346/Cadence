import { useEffect } from 'react';
import type { Track } from '../types/music';

interface UseMediaSessionParams {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  onPlay: () => void;
  onPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
}

/**
 * Integrates with native OS media controls across Windows, macOS, Linux (MPRIS),
 * ChromeOS, Android notification shade, iOS Control Center / Lock Screen,
 * and Bluetooth/headphone hardware buttons.
 */
export function useMediaSession({
  track,
  isPlaying,
  currentTime,
  duration,
  onPlay,
  onPause,
  onPrev,
  onNext,
  onSeek,
}: UseMediaSessionParams): void {
  // Update metadata when active track changes
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (!track) {
      navigator.mediaSession.metadata = null;
      return;
    }

    try {
      const artwork: MediaImage[] = track.coverArt
        ? [{ src: track.coverArt, sizes: '512x512' }]
        : [
            { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          ];

      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album || 'Cadence',
        artwork,
      });
    } catch {
      // Ignore MediaMetadata errors on older browsers
    }
  }, [track]);

  // Keep OS playback state in sync
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    navigator.mediaSession.playbackState = track ? (isPlaying ? 'playing' : 'paused') : 'none';
  }, [isPlaying, track]);

  // Sync position bar on lock screen / media flyout
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (typeof navigator.mediaSession.setPositionState !== 'function') return;
    if (!track || !Number.isFinite(duration) || duration <= 0) return;

    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: 1,
        position: Math.max(0, Math.min(duration, currentTime)),
      });
    } catch {
      // Ignore out-of-range position state updates
    }
  }, [currentTime, duration, track]);

  // Bind hardware & lock-screen action handlers
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;

    const safeSet = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Action not supported on this browser/OS
      }
    };

    safeSet('play', () => onPlay());
    safeSet('pause', () => onPause());
    safeSet('previoustrack', () => onPrev());
    safeSet('nexttrack', () => onNext());
    safeSet('seekbackward', (details) => {
      const offset = details.seekOffset ?? 10;
      onSeek(Math.max(0, currentTime - offset));
    });
    safeSet('seekforward', (details) => {
      const offset = details.seekOffset ?? 10;
      onSeek(Math.min(duration || 0, currentTime + offset));
    });
    safeSet('seekto', (details) => {
      if (typeof details.seekTime === 'number') {
        onSeek(Math.max(0, Math.min(duration || details.seekTime, details.seekTime)));
      }
    });

    return () => {
      safeSet('play', null);
      safeSet('pause', null);
      safeSet('previoustrack', null);
      safeSet('nexttrack', null);
      safeSet('seekbackward', null);
      safeSet('seekforward', null);
      safeSet('seekto', null);
    };
  }, [currentTime, duration, onNext, onPause, onPlay, onPrev, onSeek]);
}
