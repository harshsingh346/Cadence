import { FolderPlus, Heart, ListPlus, Trash2, Upload } from 'lucide-react';
import { GENRE_FILTERS } from '../data/seedTracks';
import type { SortOption, Track } from '../types/music';
import {
  formatFileSize,
  formatTime,
  formatTotalDuration,
  groupByAlbum,
  groupByArtist,
} from '../utils/musicLogic';
import { Artwork } from './Artwork';

interface LibraryViewProps {
  mode: 'library' | 'albums' | 'artists';
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  selectedGenre: string;
  onSelectGenre: (g: string) => void;
  sortBy: SortOption;
  onSortChange: (s: SortOption) => void;
  searchQuery: string;
  onClearSearch: () => void;
  onPlayTrack: (track: Track) => void;
  onPlayQueue: (queue: Track[]) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddTrackToPlaylist: (track: Track) => void;
  onDeleteLocalTrack: (trackId: string) => void;
  onTriggerFileImport: () => void;
  onTriggerFolderImport: () => void;
}

export function LibraryView({
  mode,
  tracks,
  currentTrack,
  isPlaying,
  favoriteIds,
  selectedGenre,
  onSelectGenre,
  sortBy,
  onSortChange,
  searchQuery,
  onClearSearch,
  onPlayTrack,
  onPlayQueue,
  onToggleFavorite,
  onAddTrackToPlaylist,
  onDeleteLocalTrack,
  onTriggerFileImport,
  onTriggerFolderImport,
}: LibraryViewProps) {
  if (mode === 'albums') {
    const albums = groupByAlbum(tracks);
    return (
      <div className="space-y-6 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#9D98BC] tabular-nums">
              {albums.length} {albums.length === 1 ? 'album' : 'albums'} · {tracks.length} tracks
            </p>
          </div>
          <button
            type="button"
            onClick={onTriggerFileImport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Music</span>
          </button>
        </div>

        {albums.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.14] p-12 text-center">
            <p className="text-sm font-medium text-white">No albums found</p>
            <p className="text-xs text-[#9D98BC] mt-1">Import internal audio files to populate your albums.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
            {albums.map((album) => (
              <button
                key={`${album.name}-${album.artist}`}
                type="button"
                onClick={() => onPlayQueue(album.tracks)}
                className="group text-left glass-card glass-shine glass-card-lift rounded-2xl p-3.5 focus-visible:outline-2 focus-visible:outline-[#FF455E]"
              >
                <Artwork
                  coverArt={album.coverArt}
                  palette={album.coverPalette}
                  pattern={album.coverPattern}
                  alt={`${album.name} cover`}
                  className="w-full aspect-square mb-3"
                  rounded="rounded-xl"
                />
                <div className="text-sm font-bold text-white truncate group-hover:text-[#FF8596] transition-colors">
                  {album.name}
                </div>
                <div className="text-xs text-[#9D98BC] truncate mt-0.5">{album.artist}</div>
                <div className="text-[11px] text-[#7D789C] mt-1 tabular-nums">
                  {album.tracks.length} {album.tracks.length === 1 ? 'track' : 'tracks'} · {formatTotalDuration(album.totalDuration)}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (mode === 'artists') {
    const artists = groupByArtist(tracks);
    return (
      <div className="space-y-6 pb-4">
        <p className="text-xs text-[#9D98BC] tabular-nums">
          {artists.length} {artists.length === 1 ? 'artist' : 'artists'} in library
        </p>

        {artists.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.14] p-12 text-center">
            <p className="text-sm font-medium text-white">No artists found</p>
            <p className="text-xs text-[#9D98BC] mt-1">Clear your search filter or import new music.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-4 gap-4">
            {artists.map((artist) => (
              <button
                key={artist.name}
                type="button"
                onClick={() => onPlayQueue(artist.tracks)}
                className="group flex flex-col items-center text-center glass-card glass-shine glass-card-lift rounded-2xl p-5 focus-visible:outline-2 focus-visible:outline-[#FF455E]"
              >
                <Artwork
                  coverArt={artist.coverArt}
                  palette={artist.coverPalette}
                  pattern={artist.coverPattern}
                  alt={artist.name}
                  className="w-24 h-24 mb-3.5 shadow-lg"
                  rounded="rounded-full"
                />
                <div className="text-sm font-bold text-white truncate max-w-full group-hover:text-[#FF8596] transition-colors">
                  {artist.name}
                </div>
                <div className="text-xs text-[#9D98BC] mt-1 tabular-nums">
                  {artist.tracks.length} {artist.tracks.length === 1 ? 'song' : 'songs'} · {artist.albumCount}{' '}
                  {artist.albumCount === 1 ? 'album' : 'albums'}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // All Songs / Internal Library view
  return (
    <div className="space-y-5 pb-4">
      {/* Import Dropzone Banner */}
      <div className="rounded-2xl glass-card glass-shine !border-dashed !border-white/[0.22] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-white">All Internal Music Formats</h2>
          <p className="text-xs text-[#9D98BC] mt-0.5">
            Supports MP3, WAV, FLAC, M4A/ALAC, AAC, OGG, Opus, AIFF, AU, MIDI, WebM, WMA, APE, WV, DSF, MKA, and more — drop files or scan a folder.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onTriggerFileImport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF455E] hover:bg-[#FF5B71] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Add Files</span>
          </button>
          <button
            type="button"
            onClick={onTriggerFolderImport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Scan Folder</span>
          </button>
        </div>
      </div>

      {/* Filters & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {GENRE_FILTERS.map((genre) => {
            const active = selectedGenre === genre;
            return (
              <button
                key={genre}
                type="button"
                onClick={() => onSelectGenre(genre)}
                aria-pressed={active}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#FF455E] text-white shadow-[0_6px_18px_rgba(255,69,94,0.38)]'
                    : 'glass-chip glass-shine text-[#D6D2EC] hover:text-white'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="library-sort" className="text-xs text-[#9D98BC] whitespace-nowrap">
            Sort by
          </label>
          <select
            id="library-sort"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            className="rounded-xl glass-chip px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF455E] bg-[#181432]/70"
          >
            <option value="recent">Recently Added</option>
            <option value="title">Title</option>
            <option value="artist">Artist</option>
            <option value="album">Album</option>
            <option value="duration">Duration</option>
          </select>
        </div>
      </div>

      {tracks.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#18152F]/60 p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-white">No tracks match your current filters</p>
          <p className="text-xs text-[#9D98BC]">
            {searchQuery
              ? `Nothing found for "${searchQuery}".`
              : 'Import local audio files from your device or clear genre filters.'}
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            {(searchQuery || selectedGenre !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  onClearSearch();
                  onSelectGenre('All');
                }}
                className="px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={onTriggerFileImport}
              className="px-4 py-2 rounded-xl bg-[#FF455E] hover:bg-[#FF5B71] text-xs font-semibold text-white"
            >
              Import Music
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-1">
          <div className="hidden sm:grid sm:grid-cols-[2.25rem_minmax(0,1.5fr)_minmax(0,1fr)_3.75rem_auto] md:grid-cols-[2.25rem_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_5.5rem_3.75rem_auto] items-center gap-3 px-3 pb-2 text-[11px] font-semibold tracking-wider text-[#8E89AD] border-b border-white/[0.06]">
            <span>#</span>
            <span>Title</span>
            <span>Artist</span>
            <span className="hidden md:block">Album</span>
            <span className="hidden md:block">Source</span>
            <span className="text-right">Time</span>
            <span className="w-24" aria-hidden="true" />
          </div>
          {tracks.map((track, idx) => {
            const isCurrent = currentTrack?.id === track.id;
            const isFav = favoriteIds.has(track.id);
            return (
              <div
                key={track.id}
                className={`glass-shine group grid grid-cols-[1.75rem_minmax(0,1fr)_auto] sm:grid-cols-[2.25rem_minmax(0,1.5fr)_minmax(0,1fr)_3.75rem_auto] md:grid-cols-[2.25rem_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_5.5rem_3.75rem_auto] items-center gap-3 px-2.5 sm:px-3 py-2.5 rounded-xl ${
                  isCurrent ? 'glass-row-active text-white' : 'glass-row text-[#C8C4E0]'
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
                    <div className="text-sm font-semibold text-white truncate">{track.title}</div>
                    <div className="text-[11px] text-[#8E89AD] truncate">
                      <span className="sm:hidden">{track.artist} · </span>
                      {track.genre}
                      <span className="sm:hidden font-mono tabular-nums"> · {formatTime(track.duration)}</span>
                    </div>
                  </div>
                </button>

                <div className="hidden sm:block text-sm truncate">{track.artist}</div>
                <div className="hidden md:block text-sm text-[#9D98BC] truncate">{track.album}</div>
                <div className="hidden md:block text-xs text-[#9D98BC] whitespace-nowrap truncate">
                  {track.source === 'local'
                    ? `${track.formatLabel || 'LOCAL'} · ${formatFileSize(track.fileSize)}${track.playbackUnsupported ? ' · Codec N/A' : ''}`
                    : 'Built-in'}
                </div>
                <div className="hidden sm:block font-mono text-xs text-right tabular-nums text-[#9D98BC]">
                  {formatTime(track.duration)}
                </div>

                <div className="flex items-center justify-end gap-0.5 sm:gap-1 shrink-0 w-auto sm:w-24">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(track.id)}
                    aria-label={`${isFav ? 'Remove' : 'Add'} ${track.title} ${isFav ? 'from' : 'to'} favorites`}
                    className={`p-1.5 rounded-lg transition-colors ${
                      isFav ? 'text-[#FF455E]' : 'text-[#8E89AD] hover:text-white'
                    }`}
                  >
                    <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddTrackToPlaylist(track)}
                    aria-label={`Add ${track.title} to playlist`}
                    className="p-1.5 rounded-lg text-[#8E89AD] hover:text-white transition-colors"
                  >
                    <ListPlus className="w-4 h-4" />
                  </button>
                  {track.source === 'local' && (
                    <button
                      type="button"
                      onClick={() => onDeleteLocalTrack(track.id)}
                      aria-label={`Delete local track ${track.title}`}
                      className="p-1.5 rounded-lg text-[#8E89AD] hover:text-[#FF6B81] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
