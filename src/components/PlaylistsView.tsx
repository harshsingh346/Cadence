import { ArrowDown, ArrowLeft, ArrowUp, Edit3, ListMusic, Play, Plus, Trash2, X } from 'lucide-react';
import type { Playlist, Track } from '../types/music';
import { formatTime, formatTotalDuration } from '../utils/musicLogic';
import { Artwork } from './Artwork';

interface PlaylistsViewProps {
  playlists: Playlist[];
  tracks: Track[];
  activePlaylistId: string | null;
  currentTrack: Track | null;
  isPlaying: boolean;
  onSelectPlaylist: (id: string | null) => void;
  onOpenCreate: () => void;
  onOpenRename: (playlist: Playlist) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onPlayQueue: (queue: Track[], startIndex?: number) => void;
  onRemoveTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  onAddTrackToPlaylist: (playlistId: string, trackId: string) => void;
  onMoveTrack: (playlistId: string, fromIdx: number, toIdx: number) => void;
}

export function PlaylistsView({
  playlists,
  tracks,
  activePlaylistId,
  currentTrack,
  isPlaying,
  onSelectPlaylist,
  onOpenCreate,
  onOpenRename,
  onDeletePlaylist,
  onPlayQueue,
  onRemoveTrackFromPlaylist,
  onAddTrackToPlaylist,
  onMoveTrack,
}: PlaylistsViewProps) {
  const trackMap = new Map(tracks.map((t) => [t.id, t]));
  const activePlaylist = activePlaylistId
    ? playlists.find((p) => p.id === activePlaylistId) ?? null
    : null;

  if (activePlaylist) {
    const playlistTracks = activePlaylist.trackIds
      .map((id) => trackMap.get(id))
      .filter((t): t is Track => Boolean(t));
    const totalSec = playlistTracks.reduce((acc, t) => acc + t.duration, 0);
    const availableTracks = tracks.filter((t) => !activePlaylist.trackIds.includes(t.id));

    return (
      <div className="space-y-6 pb-4">
        <button
          type="button"
          onClick={() => onSelectPlaylist(null)}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#9D98BC] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Playlists</span>
        </button>

        {/* Playlist Header Banner */}
        <div
          className="glass-card glass-shine noir-green-surface rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-5"
          style={{
            background: `linear-gradient(125deg, rgba(27,22,56,0.52) 0%, ${activePlaylist.accentPalette[1]}55 62%, ${activePlaylist.accentPalette[0]}44 100%)`,
          }}
        >
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-medium text-white/80">
              Playlist · <span className="tabular-nums">{playlistTracks.length}</span>{' '}
              {playlistTracks.length === 1 ? 'track' : 'tracks'} · {formatTotalDuration(totalSec)}
            </p>
            <h2 className="font-display text-3xl font-extrabold text-white tracking-tight">
              {activePlaylist.name}
            </h2>
            {activePlaylist.description && (
              <p className="text-sm text-white/80 leading-relaxed">{activePlaylist.description}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={playlistTracks.length === 0}
              onClick={() => onPlayQueue(playlistTracks, 0)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FF455E] hover:bg-[#FF5B71] text-white text-sm font-semibold transition-colors disabled:opacity-40"
            >
              <Play className="w-4 h-4 translate-x-[1px]" fill="currentColor" />
              <span>Play All</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenRename(activePlaylist)}
              aria-label={`Edit playlist ${activePlaylist.name}`}
              className="p-2.5 rounded-full bg-white/[0.12] hover:bg-white/[0.2] text-white transition-colors"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                onDeletePlaylist(activePlaylist.id);
                onSelectPlaylist(null);
              }}
              aria-label={`Delete playlist ${activePlaylist.name}`}
              className="p-2.5 rounded-full bg-white/[0.12] hover:bg-[#FF455E] text-white transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Playlist Tracks */}
        {playlistTracks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.14] p-8 text-center">
            <p className="text-sm font-medium text-white">This playlist is empty</p>
            <p className="text-xs text-[#9D98BC] mt-1">Add tracks from your library below.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[480px]">
              <thead>
                <tr className="text-[11px] font-semibold tracking-wider text-[#8E89AD] border-b border-white/[0.06]">
                  <th className="py-2 pl-3 pr-2 w-10">#</th>
                  <th className="py-2 px-2">Title</th>
                  <th className="py-2 px-2">Artist</th>
                  <th className="py-2 px-2 text-right w-16">Time</th>
                  <th className="py-2 pl-2 pr-3 w-28 text-right">Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {playlistTracks.map((track, idx) => {
                  const isCurrent = currentTrack?.id === track.id;
                  return (
                    <tr
                      key={track.id}
                      className={`group transition-colors ${
                        isCurrent ? 'bg-white/[0.09] noir-green-track-row-active' : 'hover:bg-white/[0.05]'
                      }`}
                    >
                      <td className="py-2.5 pl-3 pr-2 rounded-l-xl font-mono text-xs tabular-nums text-[#8E89AD]">
                        {isCurrent && isPlaying ? (
                          <div className="flex items-end gap-[2px] h-3.5 w-4">
                            <span className="w-[3px] h-full bg-[#FF455E] rounded-full animate-eq-bar-1" />
                            <span className="w-[3px] h-full bg-[#FF455E] rounded-full animate-eq-bar-2" />
                            <span className="w-[3px] h-full bg-[#FF455E] rounded-full animate-eq-bar-3" />
                          </div>
                        ) : (
                          String(idx + 1).padStart(2, '0')
                        )}
                      </td>
                      <td className="py-2.5 px-2">
                        <button
                          type="button"
                          onClick={() => onPlayQueue(playlistTracks, idx)}
                          className="flex items-center gap-3 text-left min-w-0 w-full"
                        >
                          <Artwork
                            coverArt={track.coverArt}
                            palette={track.coverPalette}
                            pattern={track.coverPattern}
                            alt={track.title}
                            className="w-9 h-9"
                            rounded="rounded-lg"
                          />
                          <span className="text-sm font-semibold text-white truncate">{track.title}</span>
                        </button>
                      </td>
                      <td className="py-2.5 px-2 text-sm text-[#B4B0D0] truncate max-w-[140px]">
                        {track.artist}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-xs text-right tabular-nums text-[#9D98BC]">
                        {formatTime(track.duration)}
                      </td>
                      <td className="py-2.5 pl-2 pr-3 rounded-r-xl text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onMoveTrack(activePlaylist.id, idx, idx - 1)}
                            aria-label={`Move ${track.title} up`}
                            className="p-1.5 rounded-lg text-[#8E89AD] hover:text-white disabled:opacity-25"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === playlistTracks.length - 1}
                            onClick={() => onMoveTrack(activePlaylist.id, idx, idx + 1)}
                            aria-label={`Move ${track.title} down`}
                            className="p-1.5 rounded-lg text-[#8E89AD] hover:text-white disabled:opacity-25"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveTrackFromPlaylist(activePlaylist.id, track.id)}
                            aria-label={`Remove ${track.title} from ${activePlaylist.name}`}
                            className="p-1.5 rounded-lg text-[#8E89AD] hover:text-[#FF6B81]"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Quick Add from Library */}
        {availableTracks.length > 0 && (
          <section className="pt-4 border-t border-white/[0.07]">
            <h3 className="font-display text-base font-bold text-white mb-3">Add from Library</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {availableTracks.slice(0, 6).map((t) => (
                <div
                  key={t.id}
                  className="glass-card glass-shine flex items-center justify-between gap-3 rounded-xl p-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Artwork
                      coverArt={t.coverArt}
                      palette={t.coverPalette}
                      pattern={t.coverPattern}
                      alt={t.title}
                      className="w-9 h-9"
                      rounded="rounded-lg"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{t.title}</div>
                      <div className="text-[11px] text-[#8E89AD] truncate">{t.artist}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddTrackToPlaylist(activePlaylist.id, t.id)}
                    aria-label={`Add ${t.title} to ${activePlaylist.name}`}
                    className="px-2.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-[#FF455E] text-white text-xs font-medium transition-colors shrink-0"
                  >
                    Add
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[#9D98BC] tabular-nums">
          {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'} saved locally
        </p>
        <button
          type="button"
          onClick={onOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FF455E] hover:bg-[#FF5B71] text-white text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>New Playlist</span>
        </button>
      </div>

      {playlists.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.14] p-12 text-center space-y-3">
          <ListMusic className="w-8 h-8 text-[#8E89AD] mx-auto" />
          <p className="text-sm font-semibold text-white">No playlists yet</p>
          <p className="text-xs text-[#9D98BC]">Create a custom playlist to organize your favorite tracks.</p>
          <button
            type="button"
            onClick={onOpenCreate}
            className="px-4 py-2 rounded-xl bg-[#FF455E] text-white text-xs font-semibold"
          >
            Create Playlist
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-4">
          {playlists.map((pl) => {
            const items = pl.trackIds
              .map((id) => trackMap.get(id))
              .filter((t): t is Track => Boolean(t));
            const totalSec = items.reduce((acc, t) => acc + t.duration, 0);
            return (
              <div
                key={pl.id}
                className="glass-card glass-shine glass-card-lift group rounded-2xl p-4 flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => onSelectPlaylist(pl.id)}
                  className="text-left focus-visible:outline-2 focus-visible:outline-[#FF455E] rounded-xl"
                >
                  <div
                    className="noir-green-surface h-28 rounded-xl mb-3.5 p-4 flex items-end justify-between relative overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, ${pl.accentPalette[1]} 0%, ${pl.accentPalette[0]} 100%)`,
                    }}
                  >
                    <div className="absolute inset-0 bg-black/20" aria-hidden="true" />
                    <span className="relative z-10 font-display text-lg font-bold text-white leading-tight line-clamp-2">
                      {pl.name}
                    </span>
                    <ListMusic className="relative z-10 w-6 h-6 text-white/75 shrink-0" />
                  </div>
                  <div className="text-xs text-[#9D98BC] line-clamp-2 min-h-[2rem]">
                    {pl.description || 'Custom local playlist'}
                  </div>
                </button>

                <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-white/[0.06]">
                  <span className="text-[11px] text-[#8E89AD] tabular-nums">
                    {items.length} {items.length === 1 ? 'track' : 'tracks'} · {formatTotalDuration(totalSec)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={items.length === 0}
                      onClick={() => onPlayQueue(items, 0)}
                      aria-label={`Play ${pl.name}`}
                      className="p-1.5 rounded-lg bg-white/[0.08] hover:bg-[#FF455E] text-white transition-colors disabled:opacity-35"
                    >
                      <Play className="w-3.5 h-3.5 translate-x-[0.5px]" fill="currentColor" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePlaylist(pl.id)}
                      aria-label={`Delete ${pl.name}`}
                      className="p-1.5 rounded-lg text-[#8E89AD] hover:text-[#FF6B81] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
