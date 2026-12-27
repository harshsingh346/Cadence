import { useEffect, useRef } from 'react';
import { Plus } from 'lucide-react';
import { GENRE_FILTERS } from '../data/seedTracks';
import type { PlayedEntry, Track } from '../types/music';
import type { AudioEngine } from '../utils/audioEngine';
import { formatRelativeTime, getActiveLyricIndex, parseLrcLyrics } from '../utils/musicLogic';
import { attachSmoothWheelScroll } from '../utils/smoothScroll';
import { Artwork } from './Artwork';
import { LiveMusicWave } from './LiveMusicWave';

interface RightRailProps {
  selectedGenre: string;
  onSelectGenre: (genre: string) => void;
  playedHistory: PlayedEntry[];
  tracks: Track[];
  currentTrack: Track | null;
  currentTime: number;
  isPlaying: boolean;
  audioEngineRef?: React.RefObject<AudioEngine | null>;
  onPlayTrack: (track: Track) => void;
  onAddTrackToPlaylist: (track: Track) => void;
  onOpenLyrics: () => void;
}

export function RightRail({
  selectedGenre,
  onSelectGenre,
  playedHistory,
  tracks,
  currentTrack,
  currentTime,
  isPlaying,
  audioEngineRef,
  onPlayTrack,
  onAddTrackToPlaylist,
  onOpenLyrics,
}: RightRailProps) {
  const trackMap = new Map(tracks.map((t) => [t.id, t]));
  const recentTracks = playedHistory
    .map((entry) => ({ entry, track: trackMap.get(entry.trackId) }))
    .filter((item): item is { entry: PlayedEntry; track: Track } => Boolean(item.track))
    .slice(0, 4);

  const parsedLyrics = currentTrack ? parseLrcLyrics(currentTrack.lyrics) : [];
  const activeLyricIdx = getActiveLyricIndex(parsedLyrics, currentTime);
  const previewLine =
    activeLyricIdx >= 0
      ? parsedLyrics[activeLyricIdx]?.text
      : parsedLyrics[0]?.text ?? null;

  const railRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    return attachSmoothWheelScroll(el);
  }, []);

  return (
    <aside
      ref={railRef}
      className="hidden xl:flex flex-col relative z-10 w-[300px] shrink-0 h-full glass-panel border-l border-white/[0.1] px-5 py-6 overflow-y-auto gap-7"
    >
      {/* Interactive Genre Filters */}
      <section aria-label="Genre filters">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="font-display text-lg font-bold text-white">Genres</h2>
          {selectedGenre !== 'All' && (
            <button
              type="button"
              onClick={() => onSelectGenre('All')}
              className="text-xs font-medium text-[#9D98BC] hover:text-white transition-colors"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {GENRE_FILTERS.map((genre) => {
            const isActive = selectedGenre === genre;
            return (
              <button
                key={genre}
                type="button"
                onClick={() => onSelectGenre(genre)}
                aria-pressed={isActive}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF455E] ${
                  isActive
                    ? 'bg-[#FF455E] text-white shadow-[0_6px_18px_rgba(255,69,94,0.38)]'
                    : 'glass-chip glass-shine text-[#D6D2EC] hover:text-white'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>
      </section>

      {/* Recently Played */}
      <section aria-label="Recently played">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="font-display text-lg font-bold text-white">Played</h2>
          <span className="text-xs text-[#8E89AD] tabular-nums">{recentTracks.length} recent</span>
        </div>
        {recentTracks.length === 0 ? (
          <p className="text-xs text-[#8E89AD]">Tracks you play will appear here.</p>
        ) : (
          <ul className="space-y-3">
            {recentTracks.map(({ entry, track }) => (
              <li key={`${entry.trackId}-${entry.playedAt}`}>
                <button
                  type="button"
                  onClick={() => onPlayTrack(track)}
                  className="w-full flex items-center gap-3 text-left group rounded-xl p-1.5 -m-1.5 glass-row glass-shine focus-visible:outline-2 focus-visible:outline-[#FF455E]"
                >
                  <Artwork
                    coverArt={track.coverArt}
                    palette={track.coverPalette}
                    pattern={track.coverPattern}
                    alt={`${track.title} album art`}
                    className="w-11 h-11"
                    rounded="rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-white truncate group-hover:text-[#FF8596] transition-colors">
                      {track.title}
                    </div>
                    <div className="text-xs text-[#9D98BC] truncate">{track.artist}</div>
                  </div>
                  <span className="text-[11px] text-[#7D789C] whitespace-nowrap shrink-0 tabular-nums">
                    {formatRelativeTime(entry.playedAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Featured Now Playing Card */}
      {currentTrack && (
        <section aria-label="Now playing card" className="mt-auto">
          <div className="glass-card glass-shine glass-card-lift rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={onOpenLyrics}
              className="block w-full aspect-square relative overflow-hidden group focus-visible:outline-2 focus-visible:outline-[#FF455E]"
              aria-label={`Open lyrics for ${currentTrack.title}`}
            >
              <Artwork
                coverArt={currentTrack.coverArt}
                palette={currentTrack.coverPalette}
                pattern={currentTrack.coverPattern}
                alt={`${currentTrack.title} cover artwork`}
                className="w-full h-full"
                rounded="rounded-none"
              />
              {isPlaying && (
                <LiveMusicWave
                  isPlaying={isPlaying}
                  audioEngineRef={audioEngineRef}
                  variant="bars"
                  height={38}
                  intensity={0.95}
                  className="absolute top-3 inset-x-4 drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
                />
              )}
              {previewLine && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3.5 text-left">
                  <p className="text-xs text-white/95 font-medium line-clamp-2 leading-relaxed">
                    {previewLine}
                  </p>
                </div>
              )}
            </button>
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">{currentTrack.title}</div>
                <div className="text-xs text-[#9D98BC] truncate">{currentTrack.artist}</div>
              </div>
              <button
                type="button"
                onClick={() => onAddTrackToPlaylist(currentTrack)}
                aria-label={`Add ${currentTrack.title} to a playlist`}
                className="w-9 h-9 rounded-full bg-white/[0.08] hover:bg-[#FF455E] text-white flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#FF455E]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      )}
    </aside>
  );
}
