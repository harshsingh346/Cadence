import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { ChevronLeft, ChevronRight, Contrast, Menu, Moon, Type, Upload } from 'lucide-react';
import { EqualizerView } from './components/EqualizerView';
import { FontSettingsModal } from './components/FontSettingsModal';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { LyricsView } from './components/LyricsView';
import { AddToPlaylistModal, CreatePlaylistModal } from './components/Modals';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PlayerBar } from './components/PlayerBar';
import { PlaylistsView } from './components/PlaylistsView';
import { Preloader } from './components/Preloader';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RightRail } from './components/RightRail';
import { Sidebar } from './components/Sidebar';
import { SleepTimerView } from './components/SleepTimerView';
import { COVER_PATTERNS, LOCAL_COVER_PALETTES, SEED_PLAYED, SEED_PLAYLISTS, SEED_TRACKS } from './data/seedTracks';
import { useMediaSession } from './hooks/useMediaSession';
import type {
  EqPreset,
  EqState,
  PlayedEntry,
  Playlist,
  RepeatMode,
  SleepTimerState,
  SortOption,
  Track,
  ViewMode,
} from './types/music';
import { AudioEngine } from './utils/audioEngine';
import {
  AUDIO_ACCEPT_ATTR,
  canBrowserQuickCheck,
  ensureTypedAudioBlob,
  getAudioExtension,
  getAudioFormatLabel,
  inferAudioMimeType,
  isAudioFile,
  transcodeFallbackToPlayableBlob,
} from './utils/audioFormats';
import { getSynthTrackUrl, parseAllAudioTags, probeAudioDurationStrict } from './utils/audioSynth';
import {
  deleteLocalTrack,
  getAllLocalTracks,
  getLocalAudioBlob,
  loadCustomLyrics,
  loadEqState,
  loadFavorites,
  loadPlayedHistory,
  loadPlaylists,
  loadVolume,
  saveCustomLyrics,
  saveEqState,
  saveFavorites,
  saveLocalTrack,
  savePlayedHistory,
  savePlaylists,
  saveVolume,
  updateLocalTrackMeta,
} from './utils/db';
import {
  BUILTIN_EQ_PRESETS,
  calculateFadeMultiplier,
  filterAndSortTracks,
  formatSleepCountdown,
  getNextTrackIndex,
  parseAudioFilename,
} from './utils/musicLogic';
import {
  applyFontFamilies,
  applyPresetFont,
  deleteCustomFont,
  getAllCustomFonts,
  loadFontPreference,
  saveCustomFontFile,
  saveFontPreference,
  type CustomFontEntry,
  type FontPreference,
} from './utils/fontManager';
import { attachSmoothWheelScroll } from './utils/smoothScroll';

type AppTheme = 'aurora' | 'noir-green';
const THEME_STORAGE_KEY = 'cadence_theme_v1';

const VIEW_META: Record<ViewMode, { kicker: string; title: string }> = {
  home: { kicker: 'Your music', title: 'Discover' },
  library: { kicker: 'Internal audio', title: 'Library' },
  albums: { kicker: 'Collections', title: 'Albums' },
  artists: { kicker: 'Directory', title: 'Artists' },
  playlists: { kicker: 'Curated', title: 'Playlists' },
  equalizer: { kicker: 'Audio shaping', title: 'Equalizer' },
  lyrics: { kicker: 'Synchronized', title: 'Lyrics' },
  'sleep-timer': { kicker: 'Auto stop', title: 'Sleep Timer' },
};

const PLAYLIST_ACCENTS: Array<[string, string]> = [
  ['#FF455E', '#6D28D9'],
  ['#38BDF8', '#4F46E5'],
  ['#F59E0B', '#DC2626'],
  ['#10B981', '#2563EB'],
  ['#EC4899', '#7C3AED'],
];

const DEFAULT_SLEEP_TIMER: SleepTimerState = {
  active: false,
  paused: false,
  mode: 'duration',
  totalSeconds: 0,
  remainingSeconds: 0,
  fadeOut: true,
  fadeDurationSeconds: 15,
};

export default function App() {
  const [customLyricsMap, setCustomLyricsMap] = useState<Record<string, string>>(() => loadCustomLyrics());
  const [tracks, setTracks] = useState<Track[]>(() =>
    SEED_TRACKS.map((t) => ({
      ...t,
      lyrics: loadCustomLyrics()[t.id] ?? t.lyrics,
    }))
  );
  const [playlists, setPlaylists] = useState<Playlist[]>(() => loadPlaylists(SEED_PLAYLISTS));
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [playedHistory, setPlayedHistory] = useState<PlayedEntry[]>(() => loadPlayedHistory(SEED_PLAYED));
  const [eqState, setEqState] = useState<EqState>(() => loadEqState());
  const [volume, setVolume] = useState<number>(() => loadVolume());
  const [isMuted, setIsMuted] = useState(false);

  // Navigation history
  const [viewHistory, setViewHistory] = useState<ViewMode[]>(['home']);
  const [historyIdx, setHistoryIdx] = useState(0);
  const activeView = viewHistory[historyIdx] ?? 'home';
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [sortBy, setSortBy] = useState<SortOption>('recent');

  // Playback state
  const [queueIds, setQueueIds] = useState<string[]>(() => SEED_TRACKS.map((t) => t.id));
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(SEED_TRACKS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(SEED_TRACKS[0].duration);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [sleepTimer, setSleepTimer] = useState<SleepTimerState>(DEFAULT_SLEEP_TIMER);

  // Modals & drag state
  const [playlistModalState, setPlaylistModalState] = useState<{
    open: boolean;
    mode: 'create' | 'rename';
    editing?: Playlist;
  }>({ open: false, mode: 'create' });
  const [addToPlaylistTrack, setAddToPlaylistTrack] = useState<Track | null>(null);
  const [fontModalOpen, setFontModalOpen] = useState(false);
  const [fontPref, setFontPref] = useState<FontPreference>(() => loadFontPreference());
  const [customFonts, setCustomFonts] = useState<CustomFontEntry[]>([]);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === 'noir-green' ? 'noir-green' : 'aurora';
    } catch {
      return 'aurora';
    }
  });

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioEngineRef = useRef<AudioEngine | null>(null);
  const objectUrlCacheRef = useRef<Map<string, string>>(new Map());
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const mainScrollRef = useRef<HTMLElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const endOfTrackStopRef = useRef(false);
  const dragCounterRef = useRef(0);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  }, []);

  // Load persisted internal audio tracks from IndexedDB on boot
  useEffect(() => {
    let active = true;
    void getAllLocalTracks().then((saved) => {
      if (!active || saved.length === 0) return;
      const lyrics = loadCustomLyrics();
      const hydrated = saved.map((t) => ({
        ...t,
        lyrics: lyrics[t.id] ?? t.lyrics,
      }));
      setTracks((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const additions = hydrated.filter((h) => !existingIds.has(h.id));
        return additions.length > 0 ? [...additions, ...prev] : prev;
      });
      setQueueIds((prev) => {
        const existing = new Set(prev);
        const addIds = hydrated.map((h) => h.id).filter((id) => !existing.has(id));
        return addIds.length > 0 ? [...addIds, ...prev] : prev;
      });
    });
    return () => {
      active = false;
    };
  }, []);

  // Load saved font preference and custom uploaded fonts from IndexedDB
  useEffect(() => {
    let active = true;
    const savedPref = loadFontPreference();
    if (!savedPref.isCustom) {
      applyPresetFont(savedPref.activeId);
    }
    void getAllCustomFonts().then((fonts) => {
      if (!active) return;
      setCustomFonts(fonts);
      if (savedPref.isCustom) {
        const match = fonts.find((f) => f.id === savedPref.activeId);
        if (match) {
          applyFontFamilies(`"${match.familyName}"`, `"${match.familyName}"`);
        } else {
          applyPresetFont('default');
          const fallback: FontPreference = { activeId: 'default', isCustom: false };
          setFontPref(fallback);
          saveFontPreference(fallback);
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Track cursor coordinates across .glass-shine cards for specular glass hover glow
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const card = target?.closest('.glass-shine') as HTMLElement | null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty('--shine-x', `${x.toFixed(1)}%`);
      card.style.setProperty('--shine-y', `${y.toFixed(1)}%`);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  // Apply and persist app theme (Aurora vs Noir Green)
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'noir-green') {
      root.dataset.theme = 'noir-green';
    } else {
      delete root.dataset.theme;
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'noir-green' ? '#020503' : '#110E24');
    }
  }, [theme]);

  // Attach butter-smooth exponential inertia wheel scrolling to main viewport
  useEffect(() => {
    const el = mainScrollRef.current;
    if (!el) return;
    return attachSmoothWheelScroll(el);
  }, []);

  // Initialize HTMLAudioElement + Web Audio Engine once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.crossOrigin = 'anonymous';
    audioElRef.current = audio;
    const engine = new AudioEngine(audio);
    audioEngineRef.current = engine;

    return () => {
      audio.pause();
      audio.src = '';
      engine.dispose();
      objectUrlCacheRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlCacheRef.current.clear();
    };
  }, []);

  // Keep refs fresh for audio event handlers
  const trackMap = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);
  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);
  const currentTrack = currentTrackId ? trackMap.get(currentTrackId) ?? null : null;
  const localTrackCount = useMemo(() => tracks.filter((t) => t.source === 'local').length, [tracks]);

  const filteredTracks = useMemo(
    () => filterAndSortTracks(tracks, searchQuery, selectedGenre, sortBy),
    [tracks, searchQuery, selectedGenre, sortBy]
  );

  // Sync persistence effects
  useEffect(() => {
    savePlaylists(playlists);
  }, [playlists]);

  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);

  useEffect(() => {
    savePlayedHistory(playedHistory);
  }, [playedHistory]);

  useEffect(() => {
    saveEqState(eqState);
    audioEngineRef.current?.applyEq(eqState.enabled, eqState.preamp, eqState.gains);
  }, [eqState]);

  useEffect(() => {
    saveVolume(volume);
    if (audioElRef.current) {
      audioElRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    saveCustomLyrics(customLyricsMap);
  }, [customLyricsMap]);

  useEffect(() => {
    endOfTrackStopRef.current = sleepTimer.active && sleepTimer.mode === 'end-of-track';
  }, [sleepTimer.active, sleepTimer.mode]);

  const resolveTrackAudioUrl = useCallback(async (track: Track): Promise<string | null> => {
    if (track.source === 'builtin') {
      return getSynthTrackUrl(track.synthPreset ?? 'midnight');
    }
    const cached = objectUrlCacheRef.current.get(track.id);
    if (cached) return cached;
    const blob = await getLocalAudioBlob(track.id);
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    objectUrlCacheRef.current.set(track.id, url);
    return url;
  }, []);

  const recordPlayed = useCallback((trackId: string) => {
    setPlayedHistory((prev) => {
      const next = [{ trackId, playedAt: Date.now() }, ...prev.filter((p) => p.trackId !== trackId)];
      return next.slice(0, 20);
    });
  }, []);

  const loadAndPlayTrack = useCallback(
    async (track: Track, autoPlay: boolean) => {
      const audio = audioElRef.current;
      if (!audio) return;

      setCurrentTrackId(track.id);
      setCurrentTime(0);
      setDuration(track.duration);

      const url = await resolveTrackAudioUrl(track);
      if (!url) {
        showToast(`Could not load audio file for "${track.title}".`);
        setIsPlaying(false);
        return;
      }

      if (audio.src !== url) {
        audio.src = url;
      }
      audio.currentTime = 0;
      audio.volume = isMuted ? 0 : volume;

      if (autoPlay) {
        audioEngineRef.current?.ensureConnected();
        audioEngineRef.current?.applyEq(eqState.enabled, eqState.preamp, eqState.gains);
        audioEngineRef.current?.setFadeMultiplier(1);
        try {
          await audio.play();
          setIsPlaying(true);
          recordPlayed(track.id);
        } catch (err) {
          // If browser rejected native codec/container, attempt Web Audio / pure-TS fallback decode
          if (track.source === 'local') {
            const rawBlob = await getLocalAudioBlob(track.id);
            if (rawBlob) {
              const transcoded = await transcodeFallbackToPlayableBlob(
                rawBlob,
                track.fileName || track.title
              );
              if (transcoded) {
                const newUrl = URL.createObjectURL(transcoded.blob);
                const prevUrl = objectUrlCacheRef.current.get(track.id);
                if (prevUrl) URL.revokeObjectURL(prevUrl);
                objectUrlCacheRef.current.set(track.id, newUrl);
                audio.src = newUrl;
                audio.currentTime = 0;
                const updated: Track = {
                  ...track,
                  duration: transcoded.duration ?? track.duration,
                  playbackUnsupported: false,
                };
                setTracks((prev) => prev.map((t) => (t.id === track.id ? updated : t)));
                void saveLocalTrack(updated, transcoded.blob);
                try {
                  await audio.play();
                  setIsPlaying(true);
                  recordPlayed(track.id);
                  return;
                } catch {
                  // Fall through to notice
                }
              }
            }
          }
          setIsPlaying(false);
          const name = err instanceof Error ? err.name : '';
          if (name === 'NotSupportedError' || track.playbackUnsupported) {
            showToast(
              `This browser cannot natively decode ${track.formatLabel || 'this audio format'}. Try converting it to FLAC, WAV, or MP3.`
            );
          }
        }
      }
    },
    [eqState.enabled, eqState.gains, eqState.preamp, isMuted, recordPlayed, resolveTrackAudioUrl, showToast, volume]
  );

  const handlePlayTrack = useCallback(
    (track: Track) => {
      if (!queueIds.includes(track.id)) {
        setQueueIds((prev) => [track.id, ...prev]);
      }
      void loadAndPlayTrack(track, true);
    },
    [loadAndPlayTrack, queueIds]
  );

  const handlePlayQueue = useCallback(
    (queue: Track[], startIndex: number = 0) => {
      if (queue.length === 0) return;
      setQueueIds(queue.map((t) => t.id));
      const target = queue[Math.max(0, Math.min(startIndex, queue.length - 1))];
      void loadAndPlayTrack(target, true);
    },
    [loadAndPlayTrack]
  );

  const handleTogglePlay = useCallback(async () => {
    const audio = audioElRef.current;
    if (!audio || !currentTrack) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    if (!audio.src) {
      await loadAndPlayTrack(currentTrack, true);
      return;
    }

    audioEngineRef.current?.ensureConnected();
    audioEngineRef.current?.applyEq(eqState.enabled, eqState.preamp, eqState.gains);
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, [currentTrack, eqState.enabled, eqState.gains, eqState.preamp, isPlaying, loadAndPlayTrack]);

  const handleStepTrack = useCallback(
    (direction: 1 | -1) => {
      const validQueue = queueIds.map((id) => trackMap.get(id)).filter((t): t is Track => Boolean(t));
      if (validQueue.length === 0) return;
      const curIdx = currentTrackId ? validQueue.findIndex((t) => t.id === currentTrackId) : -1;
      const nextIdx = getNextTrackIndex(curIdx, validQueue.length, shuffle, repeatMode, direction);
      if (nextIdx === null) {
        setIsPlaying(false);
        return;
      }
      void loadAndPlayTrack(validQueue[nextIdx], true);
    },
    [currentTrackId, loadAndPlayTrack, queueIds, repeatMode, shuffle, trackMap]
  );

  // Bind HTMLAudioElement listeners
  const stepRef = useRef(handleStepTrack);
  const repeatRef = useRef(repeatMode);
  useEffect(() => {
    stepRef.current = handleStepTrack;
  }, [handleStepTrack]);
  useEffect(() => {
    repeatRef.current = repeatMode;
  }, [repeatMode]);

  useEffect(() => {
    const audio = audioElRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onLoadedMeta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onEnded = () => {
      if (endOfTrackStopRef.current) {
        setIsPlaying(false);
        setSleepTimer(DEFAULT_SLEEP_TIMER);
        audioEngineRef.current?.setFadeMultiplier(1);
        showToast('Sleep timer stopped playback.');
        return;
      }
      if (repeatRef.current === 'one') {
        audio.currentTime = 0;
        void audio.play().catch(() => setIsPlaying(false));
        return;
      }
      stepRef.current(1);
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMeta);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMeta);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
    };
  }, [showToast]);

  // Sleep Timer countdown & gentle fade-out
  useEffect(() => {
    if (!sleepTimer.active || sleepTimer.paused || sleepTimer.mode !== 'duration') return;

    const interval = window.setInterval(() => {
      setSleepTimer((prev) => {
        if (!prev.active || prev.paused || prev.mode !== 'duration') return prev;
        const nextRemaining = Math.max(0, prev.remainingSeconds - 1);
        const fadeMult = calculateFadeMultiplier(
          nextRemaining,
          prev.fadeDurationSeconds,
          prev.fadeOut
        );
        audioEngineRef.current?.setFadeMultiplier(fadeMult);
        if (audioElRef.current) {
          audioElRef.current.volume = (isMuted ? 0 : volume) * fadeMult;
        }

        if (nextRemaining <= 0) {
          audioElRef.current?.pause();
          setIsPlaying(false);
          window.setTimeout(() => {
            audioEngineRef.current?.setFadeMultiplier(1);
            if (audioElRef.current) {
              audioElRef.current.volume = isMuted ? 0 : volume;
            }
          }, 120);
          showToast('Sleep timer finished — playback paused.');
          return { ...DEFAULT_SLEEP_TIMER, fadeOut: prev.fadeOut };
        }
        return { ...prev, remainingSeconds: nextRemaining };
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isMuted, showToast, sleepTimer.active, sleepTimer.mode, sleepTimer.paused, volume]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        void handleTogglePlay();
      } else if (e.code === 'ArrowRight' && e.shiftKey) {
        e.preventDefault();
        handleStepTrack(1);
      } else if (e.code === 'ArrowLeft' && e.shiftKey) {
        e.preventDefault();
        handleStepTrack(-1);
      } else if (e.code === 'ArrowRight' && audioElRef.current) {
        e.preventDefault();
        audioElRef.current.currentTime = Math.min(duration, audioElRef.current.currentTime + 5);
      } else if (e.code === 'ArrowLeft' && audioElRef.current) {
        e.preventDefault();
        audioElRef.current.currentTime = Math.max(0, audioElRef.current.currentTime - 5);
      } else if (e.key === 'm' || e.key === 'M') {
        setIsMuted((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [duration, handleStepTrack, handleTogglePlay]);

  // Navigation helpers
  const navigateTo = useCallback(
    (view: ViewMode) => {
      setViewHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1);
        if (sliced[sliced.length - 1] === view) return sliced;
        return [...sliced, view];
      });
      setHistoryIdx((prev) => {
        const cur = viewHistory[prev];
        return cur === view ? prev : prev + 1;
      });
    },
    [historyIdx, viewHistory]
  );

  const canGoBack = historyIdx > 0;
  const canGoForward = historyIdx < viewHistory.length - 1;

  // Import local internal audio files (supports all common & legacy audio formats)
  const importAudioFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const audioFiles = Array.from(fileList).filter(isAudioFile);
      if (audioFiles.length === 0) {
        showToast('No audio files found. Please select music files or a folder containing audio.');
        return;
      }

      const importedTracks: Track[] = [];
      let convertedCount = 0;
      let unsupportedCount = 0;

      for (let i = 0; i < audioFiles.length; i++) {
        const file = audioFiles[i];
        const ext = getAudioExtension(file.name);
        const formatLabel = getAudioFormatLabel(file.name, file.type);
        const parsedName = parseAudioFilename(file.name);
        const tags = await parseAllAudioTags(file);

        let playableBlob: Blob = ensureTypedAudioBlob(file, file.name);
        let tempUrl = URL.createObjectURL(playableBlob);
        let dur: number | null = null;
        let unsupported = false;

        // Proactively convert formats browsers rarely decode natively (AIFF, AU, MIDI)
        // or whenever native <audio> metadata probing fails
        const shouldTryTranscodeFirst = canBrowserQuickCheck(ext);
        if (!shouldTryTranscodeFirst) {
          dur = await probeAudioDurationStrict(tempUrl);
        }

        if (dur === null) {
          const transcoded = await transcodeFallbackToPlayableBlob(playableBlob, file.name);
          if (transcoded) {
            URL.revokeObjectURL(tempUrl);
            playableBlob = transcoded.blob;
            tempUrl = URL.createObjectURL(playableBlob);
            dur = transcoded.duration ?? (await probeAudioDurationStrict(tempUrl));
            convertedCount += 1;
          } else {
            // Re-check native probe once for AIFF (Safari supports native AIFF)
            if (shouldTryTranscodeFirst) {
              dur = await probeAudioDurationStrict(tempUrl);
            }
            if (dur === null) {
              unsupported = true;
              unsupportedCount += 1;
            }
          }
        }

        const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${i}`;
        objectUrlCacheRef.current.set(id, tempUrl);

        const palette = LOCAL_COVER_PALETTES[(tracks.length + i) % LOCAL_COVER_PALETTES.length];
        const pattern = COVER_PATTERNS[(tracks.length + i) % COVER_PATTERNS.length];

        const track: Track = {
          id,
          title: tags.title || parsedName.title,
          artist: tags.artist || parsedName.artist,
          album: tags.album || 'Local Library',
          genre: tags.genre || 'Ambient',
          duration: dur ?? 0,
          coverArt: tags.coverArt || undefined,
          coverPalette: palette,
          coverPattern: pattern,
          source: 'local',
          fileName: file.name,
          fileSize: file.size,
          mimeType: inferAudioMimeType(file.name, file.type),
          formatLabel,
          playbackUnsupported: unsupported,
          addedAt: Date.now() + i,
          lyrics: tags.lyrics || '',
        };

        await saveLocalTrack(track, playableBlob);
        importedTracks.push(track);
      }

      setTracks((prev) => [...importedTracks, ...prev]);
      setQueueIds((prev) => [...importedTracks.map((t) => t.id), ...prev]);

      if (unsupportedCount > 0 && unsupportedCount === importedTracks.length) {
        showToast(
          `Added ${importedTracks.length} ${importedTracks.length === 1 ? 'file' : 'files'}, but this browser cannot decode ${importedTracks[0].formatLabel}.`
        );
      } else if (convertedCount > 0) {
        showToast(
          `Added ${importedTracks.length} ${importedTracks.length === 1 ? 'track' : 'tracks'} (${convertedCount} auto-converted for browser playback).`
        );
      } else {
        showToast(
          `Added ${importedTracks.length} ${importedTracks.length === 1 ? 'track' : 'tracks'} from your device.`
        );
      }

      const firstPlayable = importedTracks.find((t) => !t.playbackUnsupported);
      if (firstPlayable) {
        void loadAndPlayTrack(firstPlayable, true);
      }
    },
    [loadAndPlayTrack, showToast, tracks.length]
  );

  // Drag & Drop handlers
  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragCounterRef.current += 1;
    if (e.dataTransfer.types.includes('Files')) {
      setIsDraggingFiles(true);
    }
  };
  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) setIsDraggingFiles(false);
  };
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };
  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragCounterRef.current = 0;
    setIsDraggingFiles(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void importAudioFiles(e.dataTransfer.files);
    }
  };

  // Handle OS app shortcut query parameters (?view=library|playlists|equalizer|lyrics|sleep-timer)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('view') as ViewMode | null;
    if (requested && requested in VIEW_META && requested !== 'home') {
      setViewHistory(['home', requested]);
      setHistoryIdx(1);
    }
  }, []);

  // Handle opening audio files directly from OS file managers via PWA File Handling API
  useEffect(() => {
    const win = window as unknown as {
      launchQueue?: {
        setConsumer: (
          consumer: (launchParams: { files?: Array<{ getFile: () => Promise<File> }> }) => void
        ) => void;
      };
    };
    if (!win.launchQueue) return;
    win.launchQueue.setConsumer((launchParams) => {
      if (!launchParams.files || launchParams.files.length === 0) return;
      void Promise.all(launchParams.files.map((handle) => handle.getFile())).then((files) => {
        if (files.length > 0) {
          void importAudioFiles(files);
        }
      });
    });
  }, [importAudioFiles]);

  // Seek handler
  const handleSeek = useCallback(
    (time: number) => {
      setCurrentTime(time);
      if (audioElRef.current) {
        audioElRef.current.currentTime = Math.max(0, Math.min(duration, time));
      }
    },
    [duration]
  );

  // Sync native OS lock-screen, Control Center, Android shade, and headphone media controls
  useMediaSession({
    track: currentTrack,
    isPlaying,
    currentTime,
    duration,
    onPlay: () => {
      if (!isPlaying) void handleTogglePlay();
    },
    onPause: () => {
      if (isPlaying) void handleTogglePlay();
    },
    onPrev: () => handleStepTrack(-1),
    onNext: () => handleStepTrack(1),
    onSeek: handleSeek,
  });

  // Favorite toggle
  const handleToggleFavorite = (trackId: string) => {
    setFavorites((prev) =>
      prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [...prev, trackId]
    );
  };

  // Delete local track
  const handleDeleteLocalTrack = async (trackId: string) => {
    await deleteLocalTrack(trackId);
    const cachedUrl = objectUrlCacheRef.current.get(trackId);
    if (cachedUrl) {
      URL.revokeObjectURL(cachedUrl);
      objectUrlCacheRef.current.delete(trackId);
    }
    setTracks((prev) => prev.filter((t) => t.id !== trackId));
    setQueueIds((prev) => prev.filter((id) => id !== trackId));
    setPlaylists((prev) =>
      prev.map((pl) => ({ ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) }))
    );
    if (currentTrackId === trackId) {
      audioElRef.current?.pause();
      setIsPlaying(false);
      setCurrentTrackId(tracks.find((t) => t.id !== trackId)?.id ?? null);
    }
    showToast('Removed track from local library.');
  };

  // Playlist CRUD
  const handleSavePlaylist = (name: string, description: string) => {
    if (playlistModalState.mode === 'rename' && playlistModalState.editing) {
      const targetId = playlistModalState.editing.id;
      setPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === targetId ? { ...pl, name, description, updatedAt: Date.now() } : pl
        )
      );
      showToast(`Updated playlist "${name}".`);
      return;
    }

    const newPlaylist: Playlist = {
      id: `pl-${Date.now()}`,
      name,
      description,
      trackIds: [],
      accentPalette: PLAYLIST_ACCENTS[playlists.length % PLAYLIST_ACCENTS.length],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setPlaylists((prev) => [newPlaylist, ...prev]);
    setActivePlaylistId(newPlaylist.id);
    navigateTo('playlists');
    showToast(`Created playlist "${name}".`);
  };

  const handleDeletePlaylist = (playlistId: string) => {
    setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
    if (activePlaylistId === playlistId) setActivePlaylistId(null);
    showToast('Playlist deleted.');
  };

  const handleToggleTrackInPlaylist = (playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const exists = pl.trackIds.includes(trackId);
        return {
          ...pl,
          trackIds: exists ? pl.trackIds.filter((id) => id !== trackId) : [...pl.trackIds, trackId],
          updatedAt: Date.now(),
        };
      })
    );
  };

  const handleMovePlaylistTrack = (playlistId: string, fromIdx: number, toIdx: number) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const copy = [...pl.trackIds];
        if (toIdx < 0 || toIdx >= copy.length) return pl;
        const [item] = copy.splice(fromIdx, 1);
        copy.splice(toIdx, 0, item);
        return { ...pl, trackIds: copy, updatedAt: Date.now() };
      })
    );
  };

  // EQ handlers
  const handleEqGainChange = (bandIndex: number, gainDb: number) => {
    setEqState((prev) => {
      const nextGains = [...prev.gains];
      nextGains[bandIndex] = gainDb;
      return { ...prev, gains: nextGains, activePresetId: 'custom' };
    });
  };

  const handleSelectEqPreset = (preset: EqPreset) => {
    setEqState((prev) => ({
      ...prev,
      enabled: true,
      preamp: preset.preamp,
      gains: [...preset.gains],
      activePresetId: preset.id,
    }));
  };

  const handleSaveCustomPreset = (name: string) => {
    const newPreset: EqPreset = {
      id: `custom-${Date.now()}`,
      name,
      gains: [...eqState.gains],
      preamp: eqState.preamp,
      isCustom: true,
    };
    setEqState((prev) => ({
      ...prev,
      activePresetId: newPreset.id,
      customPresets: [...prev.customPresets, newPreset],
    }));
    showToast(`Saved EQ preset "${name}".`);
  };

  const handleDeleteCustomPreset = (presetId: string) => {
    setEqState((prev) => ({
      ...prev,
      customPresets: prev.customPresets.filter((p) => p.id !== presetId),
      activePresetId: prev.activePresetId === presetId ? 'custom' : prev.activePresetId,
    }));
  };

  // Lyrics save
  const handleSaveLyrics = (trackId: string, rawLyrics: string) => {
    setCustomLyricsMap((prev) => ({ ...prev, [trackId]: rawLyrics }));
    setTracks((prev) =>
      prev.map((t) => {
        if (t.id !== trackId) return t;
        const updated = { ...t, lyrics: rawLyrics };
        if (updated.source === 'local') {
          void updateLocalTrackMeta(updated);
        }
        return updated;
      })
    );
    showToast('Lyrics saved.');
  };

  // Sleep Timer handlers
  const handleStartSleepDuration = (minutes: number) => {
    const total = Math.max(60, Math.round(minutes * 60));
    audioEngineRef.current?.setFadeMultiplier(1);
    if (audioElRef.current) {
      audioElRef.current.volume = isMuted ? 0 : volume;
    }
    setSleepTimer((prev) => ({
      ...prev,
      active: true,
      paused: false,
      mode: 'duration',
      totalSeconds: total,
      remainingSeconds: total,
    }));
    showToast(`Sleep timer set for ${minutes} min.`);
  };

  const handleCancelSleepTimer = () => {
    audioEngineRef.current?.setFadeMultiplier(1);
    if (audioElRef.current) {
      audioElRef.current.volume = isMuted ? 0 : volume;
    }
    setSleepTimer((prev) => ({ ...DEFAULT_SLEEP_TIMER, fadeOut: prev.fadeOut }));
  };

  const handleSelectFontPreset = (presetId: string) => {
    const preset = applyPresetFont(presetId);
    const next: FontPreference = { activeId: preset.id, isCustom: false };
    setFontPref(next);
    saveFontPreference(next);
    showToast(`Font changed to ${preset.label}.`);
  };

  const handleSelectCustomFont = (font: CustomFontEntry) => {
    applyFontFamilies(`"${font.familyName}"`, `"${font.familyName}"`);
    const next: FontPreference = { activeId: font.id, isCustom: true };
    setFontPref(next);
    saveFontPreference(next);
    showToast(`Font changed to ${font.name}.`);
  };

  const handleUploadCustomFont = async (file: File) => {
    const entry = await saveCustomFontFile(file);
    setCustomFonts((prev) => [entry, ...prev]);
    handleSelectCustomFont(entry);
  };

  const handleDeleteCustomFont = (id: string) => {
    void deleteCustomFont(id);
    setCustomFonts((prev) => prev.filter((f) => f.id !== id));
    if (fontPref.isCustom && fontPref.activeId === id) {
      handleSelectFontPreset('default');
    } else {
      showToast('Removed custom font.');
    }
  };

  const meta = VIEW_META[activeView];

  return (
    <div
      className="h-screen w-full overflow-hidden flex ambient-backdrop text-[#F4F3FA] relative"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      data-playing={isPlaying ? 'true' : 'false'}
    >
      {/* 4-second zoom-in & fade-out preloading splash */}
      <Preloader durationMs={4000} />

      {/* Ambient luminous orbs refracting behind translucent glass cards */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0" aria-hidden="true">
        <div
          className={`ambient-orb-a absolute -top-24 -left-16 rounded-full ${
            theme === 'noir-green'
              ? 'w-[340px] h-[340px] opacity-38 blur-[105px]'
              : 'w-[440px] h-[440px] opacity-40 blur-[110px]'
          }`}
          style={{
            background:
              theme === 'noir-green'
                ? 'radial-gradient(circle, #16A34A 0%, transparent 66%)'
                : 'radial-gradient(circle, #FF455E 0%, transparent 72%)',
          }}
        />
        <div
          className={`ambient-orb-b absolute top-[20%] right-[10%] rounded-full ${
            theme === 'noir-green'
              ? 'w-[430px] h-[430px] opacity-48 blur-[120px]'
              : 'w-[520px] h-[520px] opacity-45 blur-[130px]'
          }`}
          style={{
            background:
              theme === 'noir-green'
                ? 'radial-gradient(circle, #22C55E 0%, transparent 64%)'
                : 'radial-gradient(circle, #7C3AED 0%, transparent 70%)',
          }}
        />
        <div
          className={`ambient-orb-a absolute -bottom-28 left-[32%] rounded-full ${
            theme === 'noir-green'
              ? 'w-[370px] h-[370px] opacity-34 blur-[110px]'
              : 'w-[460px] h-[460px] opacity-30 blur-[120px]'
          }`}
          style={{
            background:
              theme === 'noir-green'
                ? 'radial-gradient(circle, #10B981 0%, transparent 65%)'
                : 'radial-gradient(circle, #38BDF8 0%, transparent 70%)',
          }}
        />
      </div>
      {/* Hidden File & Folder Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept={AUDIO_ACCEPT_ATTR}
        multiple
        data-testid="audio-file-input"
        className="sr-only"
        onChange={(e) => {
          if (e.target.files) void importAudioFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        accept={AUDIO_ACCEPT_ATTR}
        multiple
        webkitdirectory=""
        className="sr-only"
        onChange={(e) => {
          if (e.target.files) void importAudioFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Full-Window Drag-and-Drop Overlay */}
      {isDraggingFiles && (
        <div className="fixed inset-0 z-50 bg-[#0B0A16]/85 backdrop-blur-sm flex items-center justify-center p-6 pointer-events-none">
          <div className="rounded-3xl border-2 border-dashed border-[#FF455E] bg-[#1A1633] px-10 py-12 text-center shadow-2xl max-w-md">
            <Upload className="w-10 h-10 text-[#FF455E] mx-auto mb-3" />
            <h2 className="font-display text-2xl font-bold text-white">Drop your music files</h2>
            <p className="text-sm text-[#B4B0D0] mt-2">
              Supports MP3, WAV, FLAC, M4A/ALAC, AAC, OGG, Opus, AIFF, AU, MIDI, WebM, WMA, APE, WV, DSF, MKA, and more.
            </p>
          </div>
        </div>
      )}

      {/* Left Sidebar */}
      <Sidebar
        activeView={activeView}
        onSelectView={(v) => {
          if (v === 'playlists') setActivePlaylistId(null);
          navigateTo(v);
        }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        playlists={playlists}
        activePlaylistId={activePlaylistId}
        onSelectPlaylist={(id) => {
          setActivePlaylistId(id);
          navigateTo('playlists');
        }}
        onOpenCreatePlaylist={() => setPlaylistModalState({ open: true, mode: 'create' })}
        onTriggerFileImport={() => fileInputRef.current?.click()}
        onTriggerFolderImport={() => folderInputRef.current?.click()}
        localTrackCount={localTrackCount}
        sleepTimerActive={sleepTimer.active}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Center Main Column */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 h-full bg-transparent">
        {/* Top Header */}
        <header className="flex items-center justify-between gap-2 sm:gap-4 px-4 sm:px-7 safe-pt pb-3 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl bg-white/[0.06] text-white hover:bg-white/[0.12] shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="hidden sm:flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={!canGoBack}
                onClick={() => setHistoryIdx((i) => Math.max(0, i - 1))}
                aria-label="Go back"
                className="w-8 h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-white flex items-center justify-center disabled:opacity-30 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!canGoForward}
                onClick={() => setHistoryIdx((i) => Math.min(viewHistory.length - 1, i + 1))}
                aria-label="Go forward"
                className="w-8 h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-white flex items-center justify-center disabled:opacity-30 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#9D98BC] leading-tight hidden sm:block">
                {meta.kicker}
              </p>
              <h1 className="font-display text-lg sm:text-2xl font-extrabold tracking-tight text-white truncate">
                {meta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {sleepTimer.active && (
              <button
                type="button"
                onClick={() => navigateTo('sleep-timer')}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FF455E]/15 text-[#FF8596] hover:bg-[#FF455E]/25 text-xs font-medium whitespace-nowrap transition-colors"
              >
                <Moon className="w-3.5 h-3.5" />
                <span className="font-mono tabular-nums">
                  {sleepTimer.mode === 'end-of-track'
                    ? 'End of track'
                    : formatSleepCountdown(sleepTimer.remainingSeconds)}
                </span>
              </button>
            )}
            <button
              type="button"
              data-testid="theme-toggle-button"
              aria-pressed={theme === 'noir-green'}
              aria-label={
                theme === 'noir-green'
                  ? 'Switch to Aurora glass theme'
                  : 'Switch to Black & Green dark theme'
              }
              title={
                theme === 'noir-green'
                  ? 'Switch to Aurora theme'
                  : 'Switch to Black & Green theme'
              }
              onClick={() => {
                const next: AppTheme = theme === 'noir-green' ? 'aurora' : 'noir-green';
                setTheme(next);
                showToast(
                  next === 'noir-green'
                    ? 'Switched to Black & Green theme.'
                    : 'Switched to Aurora theme.'
                );
              }}
              className="glass-chip glass-shine inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 rounded-xl text-white text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF455E]"
            >
              {theme === 'noir-green' ? (
                <span className="w-3 h-3 rounded-full bg-[#22C55E] shadow-[0_0_8px_rgba(34,197,94,0.85)] shrink-0" />
              ) : (
                <Contrast className="w-3.5 h-3.5 shrink-0 text-[#4ADE80]" />
              )}
              <span className="hidden md:inline">
                {theme === 'noir-green' ? 'Black & Green' : 'Theme'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setFontModalOpen(true)}
              aria-label="Fonts and typography settings"
              className="glass-chip glass-shine inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 rounded-xl text-white text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF455E]"
            >
              <Type className="w-3.5 h-3.5 shrink-0 text-[#C4B5FD]" />
              <span className="hidden sm:inline">Fonts</span>
            </button>
            <PWAInstallButton
              variant="header"
              onInstalled={() => showToast('Cadence installed.')}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Import music files"
              className="lg:hidden inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 rounded-xl bg-[#FF455E] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Import</span>
            </button>
          </div>
        </header>

        {/* Scrollable View Body */}
        <main ref={mainScrollRef} className="flex-1 overflow-y-auto px-5 sm:px-7 pt-2 pb-4">
          {activeView === 'home' && (
            <HomeView
              tracks={filteredTracks}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              favoriteIds={favoriteSet}
              selectedGenre={selectedGenre}
              audioEngineRef={audioEngineRef}
              onPlayTrack={handlePlayTrack}
              onTogglePlay={() => void handleTogglePlay()}
              onToggleFavorite={handleToggleFavorite}
              onAddTrackToPlaylist={(t) => setAddToPlaylistTrack(t)}
              onOpenLyrics={() => navigateTo('lyrics')}
              onShowAllLibrary={() => navigateTo('library')}
            />
          )}

          {(activeView === 'library' || activeView === 'albums' || activeView === 'artists') && (
            <LibraryView
              mode={activeView}
              tracks={filteredTracks}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              favoriteIds={favoriteSet}
              selectedGenre={selectedGenre}
              onSelectGenre={setSelectedGenre}
              sortBy={sortBy}
              onSortChange={setSortBy}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery('')}
              onPlayTrack={handlePlayTrack}
              onPlayQueue={handlePlayQueue}
              onToggleFavorite={handleToggleFavorite}
              onAddTrackToPlaylist={(t) => setAddToPlaylistTrack(t)}
              onDeleteLocalTrack={(id) => void handleDeleteLocalTrack(id)}
              onTriggerFileImport={() => fileInputRef.current?.click()}
              onTriggerFolderImport={() => folderInputRef.current?.click()}
            />
          )}

          {activeView === 'playlists' && (
            <PlaylistsView
              playlists={playlists}
              tracks={tracks}
              activePlaylistId={activePlaylistId}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onSelectPlaylist={setActivePlaylistId}
              onOpenCreate={() => setPlaylistModalState({ open: true, mode: 'create' })}
              onOpenRename={(pl) =>
                setPlaylistModalState({ open: true, mode: 'rename', editing: pl })
              }
              onDeletePlaylist={handleDeletePlaylist}
              onPlayQueue={handlePlayQueue}
              onRemoveTrackFromPlaylist={handleToggleTrackInPlaylist}
              onAddTrackToPlaylist={handleToggleTrackInPlaylist}
              onMoveTrack={handleMovePlaylistTrack}
            />
          )}

          {activeView === 'equalizer' && (
            <EqualizerView
              eqState={eqState}
              isPlaying={isPlaying}
              audioEngineRef={audioEngineRef}
              onToggleEnabled={() => setEqState((prev) => ({ ...prev, enabled: !prev.enabled }))}
              onGainChange={handleEqGainChange}
              onPreampChange={(preamp) => setEqState((prev) => ({ ...prev, preamp }))}
              onSelectPreset={handleSelectEqPreset}
              onSaveCustomPreset={handleSaveCustomPreset}
              onDeleteCustomPreset={handleDeleteCustomPreset}
              onResetFlat={() => handleSelectEqPreset(BUILTIN_EQ_PRESETS[0])}
            />
          )}

          {activeView === 'lyrics' && (
            <LyricsView
              currentTrack={currentTrack}
              currentTime={currentTime}
              isPlaying={isPlaying}
              audioEngineRef={audioEngineRef}
              onSeek={handleSeek}
              onSaveLyrics={handleSaveLyrics}
            />
          )}

          {activeView === 'sleep-timer' && (
            <SleepTimerView
              timer={sleepTimer}
              onStartDuration={handleStartSleepDuration}
              onStartEndOfTrack={() => {
                setSleepTimer((prev) => ({
                  ...prev,
                  active: true,
                  paused: false,
                  mode: 'end-of-track',
                  totalSeconds: 0,
                  remainingSeconds: 0,
                }));
                showToast('Playback will stop after the current track.');
              }}
              onTogglePause={() => setSleepTimer((prev) => ({ ...prev, paused: !prev.paused }))}
              onAddFiveMinutes={() =>
                setSleepTimer((prev) => ({
                  ...prev,
                  totalSeconds: prev.totalSeconds + 300,
                  remainingSeconds: prev.remainingSeconds + 300,
                }))
              }
              onCancel={handleCancelSleepTimer}
              onToggleFadeOut={() => setSleepTimer((prev) => ({ ...prev, fadeOut: !prev.fadeOut }))}
            />
          )}
        </main>

        {/* Bottom Floating Playback Deck */}
        <div className="px-4 sm:px-7 safe-pb pt-1 shrink-0">
          <PlayerBar
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            volume={volume}
            isMuted={isMuted}
            shuffle={shuffle}
            repeatMode={repeatMode}
            isFavorite={currentTrack ? favoriteSet.has(currentTrack.id) : false}
            activeView={activeView}
            sleepTimer={sleepTimer}
            eqEnabled={eqState.enabled}
            audioEngineRef={audioEngineRef}
            onTogglePlay={() => void handleTogglePlay()}
            onPrev={() => handleStepTrack(-1)}
            onNext={() => handleStepTrack(1)}
            onSeek={handleSeek}
            onVolumeChange={(v) => {
              setVolume(v);
              if (v > 0 && isMuted) setIsMuted(false);
            }}
            onToggleMute={() => setIsMuted((m) => !m)}
            onToggleShuffle={() => setShuffle((s) => !s)}
            onCycleRepeat={() =>
              setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off'))
            }
            onToggleFavorite={() => currentTrack && handleToggleFavorite(currentTrack.id)}
            onAddToPlaylist={() => currentTrack && setAddToPlaylistTrack(currentTrack)}
            onNavigateView={navigateTo}
          />
        </div>
      </div>

      {/* Right Rail (Desktop xl+) */}
      <RightRail
        selectedGenre={selectedGenre}
        onSelectGenre={(g) => setSelectedGenre(g)}
        playedHistory={playedHistory}
        tracks={tracks}
        currentTrack={currentTrack}
        currentTime={currentTime}
        isPlaying={isPlaying}
        audioEngineRef={audioEngineRef}
        onPlayTrack={handlePlayTrack}
        onAddTrackToPlaylist={(t) => setAddToPlaylistTrack(t)}
        onOpenLyrics={() => navigateTo('lyrics')}
      />

      {/* Modals */}
      <CreatePlaylistModal
        key={`${playlistModalState.open}-${playlistModalState.mode}-${playlistModalState.editing?.id ?? 'new'}`}
        isOpen={playlistModalState.open}
        mode={playlistModalState.mode}
        initialName={playlistModalState.editing?.name ?? ''}
        initialDescription={playlistModalState.editing?.description ?? ''}
        onClose={() => setPlaylistModalState({ open: false, mode: 'create' })}
        onSubmit={handleSavePlaylist}
      />
      <AddToPlaylistModal
        track={addToPlaylistTrack}
        playlists={playlists}
        onClose={() => setAddToPlaylistTrack(null)}
        onToggleTrackInPlaylist={handleToggleTrackInPlaylist}
        onOpenCreateNew={() => setPlaylistModalState({ open: true, mode: 'create' })}
      />
      <FontSettingsModal
        isOpen={fontModalOpen}
        preference={fontPref}
        customFonts={customFonts}
        onClose={() => setFontModalOpen(false)}
        onSelectPreset={handleSelectFontPreset}
        onSelectCustomFont={handleSelectCustomFont}
        onUploadCustomFont={handleUploadCustomFont}
        onDeleteCustomFont={handleDeleteCustomFont}
        onReset={() => handleSelectFontPreset('default')}
      />

      {/* Offline status notice */}
      <OfflineIndicator />

      {/* Toast feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#241E46] border border-white/[0.15] text-xs font-medium text-white shadow-2xl whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
