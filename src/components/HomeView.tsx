import { useEffect, useRef } from 'react';
import { Heart, ListPlus, Mic2, Pause, Play } from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../utils/musicLogic';
import type { AudioEngine } from '../utils/audioEngine';
import { Artwork } from './Artwork';
import { LiveMusicWave } from './LiveMusicWave';

interface HomeViewProps {
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  selectedGenre: string;
  audioEngineRef: React.RefObject<AudioEngine | null>;
  onPlayTrack: (track: Track) => void;
  onTogglePlay: () => void;
  onToggleFavorite: (trackId: string) => void;
  onAddTrackToPlaylist: (track: Track) => void;
  onOpenLyrics: () => void;
  onShowAllLibrary: () => void;
}

export function HomeView({
  tracks,
  currentTrack,
  isPlaying,
  favoriteIds,
  selectedGenre,
  audioEngineRef,
  onPlayTrack,
  onTogglePlay,
  onToggleFavorite,
  onAddTrackToPlaylist,
  onOpenLyrics,
  onShowAllLibrary,
}: HomeViewProps) {
  const featured = currentTrack ?? tracks[0] ?? null;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Subtle ambient waveform/spectrum overlay on the featured banner
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const barCount = 42;
    const freqData = new Uint8Array(new ArrayBuffer(128));
    let phase = 0;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const engine = audioEngineRef.current;
      const hasAudio = isPlaying && engine ? engine.getFrequencyData(freqData) : false;
      phase += isPlaying ? 0.045 : 0.008;

      const gap = 5;
      const barW = Math.max(3, (w - gap * (barCount - 1)) / barCount);

      for (let i = 0; i < barCount; i++) {
        let energy = 0.12 + 0.08 * Math.sin(phase + i * 0.35);
        if (hasAudio) {
          const bin = Math.min(freqData.length - 1, Math.floor((i / barCount) * 48));
          const measured = freqData[bin] / 255;
          energy = Math.max(energy, measured * 0.92);
        } else if (isPlaying) {
          energy = 0.25 + 0.35 * Math.abs(Math.sin(phase * 1.6 + i * 0.42));
        }

        const barH = Math.max(6, energy * (h * 0.72));
        const x = i * (barW + gap);
        const y = h - barH;
        const isNoir = document.documentElement.dataset.theme === 'noir-green';
        const grad = ctx.createLinearGradient(0, y, 0, h);
        if (isNoir) {
          grad.addColorStop(0, 'rgba(134, 239, 172, 0.58)');
          grad.addColorStop(1, 'rgba(16, 185, 129, 0.16)');
        } else {
          grad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
          grad.addColorStop(1, 'rgba(255, 69, 94, 0.2)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, 3);
        ctx.fill();
      }

      if (isPlaying) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    render();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, audioEngineRef, featured?.id]);

  return (
    <div className="space-y-7 pb-4">
      {/* Featured Spotlight Banner */}
      {featured && (
        <section
          aria-label="Featured track"
          className="glass-card glass-shine glass-card-lift noir-green-surface relative overflow-hidden rounded-3xl p-6 sm:p-8 min-h-[220px] flex flex-col justify-between"
          style={{
            background: `linear-gradient(125deg, rgba(30,23,64,0.48) 0%, ${featured.coverPalette[1]}55 56%, ${featured.coverPalette[0]}44 100%)`,
          }}
        >
          {/* Subtle glass tint scrim for crisp readability */}
          <div
            className="noir-green-scrim absolute inset-0 bg-gradient-to-r from-[#0E0B1E]/62 via-[#15112C]/38 to-transparent pointer-events-none"
            aria-hidden="true"
          />

          {/* Live audio spectrum bars on right side */}
          <canvas
            ref={canvasRef}
            width={420}
            height={140}
            data-testid="hero-spectrum-canvas"
            className="hidden sm:block absolute right-6 bottom-0 w-[44%] h-[68%] opacity-65 pointer-events-none"
            aria-hidden="true"
          />

          {/* Flowing live music wave ribbon when playing */}
          <LiveMusicWave
            isPlaying={isPlaying}
            audioEngineRef={audioEngineRef}
            variant="ribbon"
            height={68}
            intensity={1.05}
            className="absolute inset-x-0 bottom-0 z-[5]"
          />

          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="max-w-lg">
              <p className="text-xs font-medium text-[#D6D2EC] mb-2">
                {featured.source === 'local' ? 'Internal Library' : 'Featured Track'}
                <span className="mx-2 text-white/40" aria-hidden="true">·</span>
                <span>{featured.genre}</span>
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.1] [text-wrap:balance]">
                {featured.title}
              </h2>
              <p className="mt-2.5 text-sm text-[#D6D2EC]">
                <span>{featured.artist}</span>
                <span className="mx-2 text-white/40" aria-hidden="true">·</span>
                <span>{featured.album}</span>
                <span className="mx-2 text-white/40" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatTime(featured.duration)}</span>
              </p>
            </div>
            <div className="hidden md:block shrink-0">
              <Artwork
                coverArt={featured.coverArt}
                palette={featured.coverPalette}
                pattern={featured.coverPattern}
                alt={`${featured.title} artwork`}
                className="w-24 h-24 shadow-2xl"
                rounded="rounded-2xl"
              />
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3 mt-6">
            <button
              type="button"
              onClick={() => {
                if (currentTrack?.id === featured.id) {
                  onTogglePlay();
                } else {
                  onPlayTrack(featured);
                }
              }}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#FF455E] hover:bg-[#FF5B71] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {currentTrack?.id === featured.id && isPlaying ? (
                <>
                  <Pause className="w-4 h-4" fill="currentColor" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 translate-x-[1px]" fill="currentColor" />
                  <span>Play</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenLyrics}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/[0.1] hover:bg-white/[0.18] border border-white/[0.16] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            >
              <Mic2 className="w-4 h-4" />
              <span>Lyrics</span>
            </button>
          </div>
        </section>
      )}

      {/* Playlist / Track Table */}
      <section aria-label="Track queue">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-baseline gap-3">
            <h2 className="font-display text-2xl font-bold text-white">Up Next</h2>
            {selectedGenre !== 'All' && (
              <span className="text-xs text-[#9D98BC]">{selectedGenre}</span>
            )}
          </div>
          <button
            type="button"
            onClick={onShowAllLibrary}
            className="text-xs font-medium text-[#9D98BC] hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Show all
          </button>
        </div>

        {tracks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.14] p-10 text-center">
            <p className="text-sm font-medium text-white">No tracks match this filter.</p>
            <p className="text-xs text-[#9D98BC] mt-1">Try another search or import your internal music files.</p>
          </div>
        ) : (
          <div className="space-y-1">
            {/* Desktop column header */}
            <div className="hidden sm:grid sm:grid-cols-[2.25rem_minmax(0,1.6fr)_minmax(0,1fr)_3.75rem_minmax(0,1.1fr)_4.5rem] items-center gap-3 px-3 pb-2 text-[11px] font-semibold tracking-wider text-[#8E89AD] border-b border-white/[0.06]">
              <span>#</span>
              <span>Title</span>
              <span>Artist</span>
              <span className="text-right">Time</span>
              <span className="hidden md:block">Album</span>
              <span className="text-right sr-only">Actions</span>
            </div>

            {tracks.slice(0, 8).map((track, idx) => {
              const isCurrent = currentTrack?.id === track.id;
              const isFav = favoriteIds.has(track.id);
              return (
                <div
                  key={track.id}
                  className={`glass-shine group grid grid-cols-[1.75rem_minmax(0,1fr)_auto] sm:grid-cols-[2.25rem_minmax(0,1.6fr)_minmax(0,1fr)_3.75rem_minmax(0,1.1fr)_4.5rem] items-center gap-3 px-2.5 sm:px-3 py-2.5 rounded-xl ${
                    isCurrent
                      ? 'glass-row-active text-white'
                      : 'glass-row text-[#C8C4E0]'
                  }`}
                >
                  <div className="font-mono text-xs tabular-nums flex items-center justify-center sm:justify-start">
                    {isCurrent && isPlaying ? (
                      <div className="flex items-end gap-[2px] h-3.5 w-4" aria-label="Playing">
                        <span className="w-[3px] h-full bg-[#FF455E] rounded-full animate-eq-bar-1" />
                        <span className="w-[3px] h-full bg-[#FF455E] rounded-full animate-eq-bar-2" />
                        <span className="w-[3px] h-full bg-[#FF455E] rounded-full animate-eq-bar-3" />
                      </div>
                    ) : (
                      <span className={isCurrent ? 'text-[#FF455E]' : 'text-[#8E89AD]'}>
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onPlayTrack(track)}
                    className="flex items-center gap-3 text-left min-w-0 focus-visible:outline-2 focus-visible:outline-[#FF455E] rounded-lg"
                  >
                    <Artwork
                      coverArt={track.coverArt}
                      palette={track.coverPalette}
                      pattern={track.coverPattern}
                      alt={track.title}
                      className="w-10 h-10 sm:w-9 sm:h-9"
                      rounded="rounded-lg"
                    />
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-semibold truncate ${
                          isCurrent ? 'text-white' : 'text-[#F0EEF8] group-hover:text-white'
                        }`}
                      >
                        {track.title}
                      </div>
                      <div className="text-xs text-[#9D98BC] truncate sm:hidden">
                        {track.artist} · <span className="font-mono tabular-nums">{formatTime(track.duration)}</span>
                      </div>
                    </div>
                  </button>

                  <div className="hidden sm:block text-sm truncate">{track.artist}</div>
                  <div className="hidden sm:block font-mono text-xs text-right tabular-nums text-[#9D98BC]">
                    {formatTime(track.duration)}
                  </div>
                  <div className="hidden md:block text-sm text-[#9D98BC] truncate">
                    {track.album}
                  </div>

                  <div className="flex items-center justify-end gap-0.5 sm:gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(track.id)}
                      aria-label={`${isFav ? 'Remove' : 'Add'} ${track.title} ${isFav ? 'from' : 'to'} favorites`}
                      className={`p-1.5 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#FF455E] ${
                        isFav ? 'text-[#FF455E]' : 'text-[#8E89AD] hover:text-white'
                      }`}
                    >
                      <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddTrackToPlaylist(track)}
                      aria-label={`Add ${track.title} to playlist`}
                      className="p-1.5 rounded-lg text-[#8E89AD] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF455E]"
                    >
                      <ListPlus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
