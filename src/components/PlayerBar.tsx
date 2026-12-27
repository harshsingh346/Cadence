import {
  Heart,
  ListPlus,
  Mic2,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { RepeatMode, SleepTimerState, Track, ViewMode } from '../types/music';
import type { AudioEngine } from '../utils/audioEngine';
import { formatSleepCountdown, formatTime } from '../utils/musicLogic';
import { Artwork } from './Artwork';
import { LiveMusicWave } from './LiveMusicWave';

interface PlayerBarProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  isFavorite: boolean;
  activeView: ViewMode;
  sleepTimer: SleepTimerState;
  eqEnabled: boolean;
  audioEngineRef?: React.RefObject<AudioEngine | null>;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: () => void;
  onAddToPlaylist: () => void;
  onNavigateView: (view: ViewMode) => void;
}

export function PlayerBar({
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  shuffle,
  repeatMode,
  isFavorite,
  activeView,
  sleepTimer,
  eqEnabled,
  audioEngineRef,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onAddToPlaylist,
  onNavigateView,
}: PlayerBarProps) {
  const safeDuration = Math.max(duration, currentTrack?.duration ?? 0, 1);
  const progressPct = Math.max(0, Math.min(100, (currentTime / safeDuration) * 100));
  const effectiveVolume = isMuted ? 0 : volume;
  const volPct = Math.max(0, Math.min(100, effectiveVolume * 100));

  const VolumeIcon = effectiveVolume === 0 ? VolumeX : effectiveVolume < 0.5 ? Volume1 : Volume2;

  return (
    <div
      className="glass-card-strong glass-shine relative rounded-2xl lg:rounded-3xl px-4 py-3 lg:px-6 lg:py-4 overflow-hidden"
      role="region"
      aria-label="Audio playback controls"
    >
      {/* Live flowing music wave ribbon behind controls while playing */}
      <LiveMusicWave
        isPlaying={isPlaying}
        audioEngineRef={audioEngineRef}
        variant="ribbon"
        height={64}
        intensity={0.92}
        className="absolute inset-x-0 bottom-0 opacity-65 z-0"
      />

      {/* Top Row: Actions | Transport | Volume */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        {/* Left: Track info on mobile OR Quick action capsule on desktop */}
        <div className="flex items-center gap-2 min-w-0 lg:w-auto flex-1 lg:flex-initial">
          {/* Mobile mini artwork + title */}
          {currentTrack && (
            <button
              type="button"
              onClick={() => onNavigateView('lyrics')}
              className="flex lg:hidden items-center gap-2.5 min-w-0 text-left"
            >
              <Artwork
                coverArt={currentTrack.coverArt}
                palette={currentTrack.coverPalette}
                pattern={currentTrack.coverPattern}
                alt={currentTrack.title}
                className="w-10 h-10"
                rounded="rounded-lg"
              />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">{currentTrack.title}</div>
                <div className="text-xs text-[#9D98BC] truncate">{currentTrack.artist}</div>
              </div>
            </button>
          )}

          {/* Desktop action tray */}
          <div className="hidden lg:flex items-center gap-1 bg-white/[0.05] border border-white/[0.06] rounded-xl px-1.5 py-1">
            <button
              type="button"
              onClick={onToggleFavorite}
              disabled={!currentTrack}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              aria-pressed={isFavorite}
              className={`p-2 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#FF455E] disabled:opacity-40 ${
                isFavorite ? 'text-[#FF455E]' : 'text-[#B4B0D0] hover:text-white'
              }`}
            >
              <Heart className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={onAddToPlaylist}
              disabled={!currentTrack}
              aria-label="Add current track to playlist"
              className="p-2 rounded-lg text-[#B4B0D0] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF455E] disabled:opacity-40"
            >
              <ListPlus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateView(activeView === 'lyrics' ? 'home' : 'lyrics')}
              aria-label="Toggle lyrics view"
              aria-pressed={activeView === 'lyrics'}
              className={`p-2 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#FF455E] ${
                activeView === 'lyrics'
                  ? 'bg-white/[0.12] text-white'
                  : 'text-[#B4B0D0] hover:text-white'
              }`}
            >
              <Mic2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateView(activeView === 'equalizer' ? 'home' : 'equalizer')}
              aria-label="Toggle equalizer view"
              aria-pressed={activeView === 'equalizer'}
              className={`p-2 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#FF455E] ${
                activeView === 'equalizer'
                  ? 'bg-white/[0.12] text-white'
                  : eqEnabled
                  ? 'text-[#B4B0D0] hover:text-white'
                  : 'text-[#6D6889] hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Center: Primary Transport */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onCycleRepeat}
            aria-label={`Repeat mode: ${repeatMode}`}
            className={`hidden sm:inline-flex p-2 rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-[#FF455E] ${
              repeatMode !== 'off'
                ? 'text-[#FF455E] bg-[#FF455E]/10'
                : 'text-[#9D98BC] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            {repeatMode === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onPrev}
            disabled={!currentTrack}
            aria-label="Previous track"
            className="p-2 rounded-xl text-[#E6E4F2] hover:text-white hover:bg-white/[0.08] transition-colors disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#FF455E]"
          >
            <SkipBack className="w-5 h-5" fill="currentColor" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            disabled={!currentTrack}
            aria-label={isPlaying ? 'Pause playback' : 'Start playback'}
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white text-[#120F24] hover:scale-105 active:scale-95 flex items-center justify-center transition-transform disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF455E]"
          >
            {isPlaying ? (
              <Pause className="w-5 h-5" fill="currentColor" />
            ) : (
              <Play className="w-5 h-5 translate-x-[1px]" fill="currentColor" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!currentTrack}
            aria-label="Next track"
            className="p-2 rounded-xl text-[#E6E4F2] hover:text-white hover:bg-white/[0.08] transition-colors disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#FF455E]"
          >
            <SkipForward className="w-5 h-5" fill="currentColor" />
          </button>

          <button
            type="button"
            onClick={onToggleShuffle}
            aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
            aria-pressed={shuffle}
            className={`hidden sm:inline-flex p-2 rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-[#FF455E] ${
              shuffle
                ? 'text-[#FF455E] bg-[#FF455E]/10'
                : 'text-[#9D98BC] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <Shuffle className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Sleep Timer & Volume */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateView(activeView === 'sleep-timer' ? 'home' : 'sleep-timer')}
            aria-label="Open sleep timer"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF455E] ${
              sleepTimer.active
                ? 'bg-[#FF455E]/15 text-[#FF8596]'
                : 'text-[#B4B0D0] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            {sleepTimer.active ? (
              <span className="font-mono tabular-nums">
                {sleepTimer.mode === 'end-of-track'
                  ? 'Track end'
                  : formatSleepCountdown(sleepTimer.remainingSeconds)}
              </span>
            ) : null}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="p-1.5 rounded-lg text-[#B4B0D0] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF455E]"
            >
              <VolumeIcon className="w-4 h-4" />
            </button>
            <div className="relative w-24 h-4 flex items-center">
              <div className="absolute inset-x-0 h-1 rounded-full bg-white/[0.14] overflow-hidden">
                <div
                  className="h-full bg-white rounded-full"
                  style={{ width: `${volPct}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={effectiveVolume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                aria-label="Volume"
                className="cadence-range relative z-10 w-full h-4"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Scrubbable Timeline */}
      <div className="relative z-10 flex items-center gap-3 mt-2.5 lg:mt-3.5">
        <span className="font-mono text-[11px] text-[#9D98BC] tabular-nums w-10 text-right shrink-0">
          {formatTime(currentTime)}
        </span>
        <div className="relative flex-1 h-4 flex items-center group">
          <div className="absolute inset-x-0 h-1 rounded-full bg-white/[0.14] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#FF455E] to-[#FF8A9A] rounded-full transition-[width] duration-75"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={safeDuration}
            step={0.1}
            value={Math.min(currentTime, safeDuration)}
            onChange={(e) => onSeek(Number(e.target.value))}
            disabled={!currentTrack}
            aria-label="Seek track position"
            className="cadence-range relative z-10 w-full h-4"
          />
        </div>
        <span className="font-mono text-[11px] text-[#9D98BC] tabular-nums w-10 shrink-0">
          {formatTime(currentTrack?.duration ?? duration)}
        </span>
      </div>
    </div>
  );
}
