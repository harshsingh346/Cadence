import { useState, type FormEvent } from 'react';
import { Check, ListMusic, Plus, X } from 'lucide-react';
import type { Playlist, Track } from '../types/music';

interface CreatePlaylistModalProps {
  isOpen: boolean;
  initialName?: string;
  initialDescription?: string;
  mode?: 'create' | 'rename';
  onClose: () => void;
  onSubmit: (name: string, description: string) => void;
}

export function CreatePlaylistModal({
  isOpen,
  initialName = '',
  initialDescription = '',
  mode = 'create',
  onClose,
  onSubmit,
}: CreatePlaylistModalProps) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a playlist name.');
      return;
    }
    onSubmit(trimmed, description.trim());
    setName('');
    setDescription('');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="playlist-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl glass-card-strong p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 id="playlist-modal-title" className="font-display text-xl font-bold text-white">
            {mode === 'rename' ? 'Edit Playlist' : 'Create Playlist'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-xl text-[#9D98BC] hover:text-white hover:bg-white/[0.08]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="playlist-name-input" className="block text-xs font-medium text-[#C8C4E0] mb-1.5">
              Playlist Name
            </label>
            <input
              id="playlist-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Late Night Drives"
              autoFocus
              className="w-full rounded-xl bg-[#110E24] border border-white/[0.1] px-3.5 py-2.5 text-sm text-white placeholder-[#7D789C] focus:outline-none focus:border-[#FF455E]"
            />
            {error && <p className="text-xs text-[#FF7B8E] mt-1.5">{error}</p>}
          </div>

          <div>
            <label htmlFor="playlist-desc-input" className="block text-xs font-medium text-[#C8C4E0] mb-1.5">
              Description (optional)
            </label>
            <textarea
              id="playlist-desc-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Add a short mood or note"
              className="w-full rounded-xl bg-[#110E24] border border-white/[0.1] px-3.5 py-2.5 text-sm text-white placeholder-[#7D789C] focus:outline-none focus:border-[#FF455E] resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-sm font-medium text-[#E6E4F2] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#FF455E] hover:bg-[#FF5B71] text-sm font-semibold text-white transition-colors"
            >
              {mode === 'rename' ? 'Save Changes' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AddToPlaylistModalProps {
  track: Track | null;
  playlists: Playlist[];
  onClose: () => void;
  onToggleTrackInPlaylist: (playlistId: string, trackId: string) => void;
  onOpenCreateNew: () => void;
}

export function AddToPlaylistModal({
  track,
  playlists,
  onClose,
  onToggleTrackInPlaylist,
  onOpenCreateNew,
}: AddToPlaylistModalProps) {
  if (!track) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-to-playlist-title"
    >
      <div className="w-full max-w-sm rounded-3xl glass-card-strong p-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h2 id="add-to-playlist-title" className="font-display text-lg font-bold text-white">
              Add to Playlist
            </h2>
            <p className="text-xs text-[#9D98BC] truncate mt-0.5">
              {track.title} · {track.artist}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-xl text-[#9D98BC] hover:text-white hover:bg-white/[0.08]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ul className="space-y-1.5 max-h-60 overflow-y-auto mb-4">
          {playlists.length === 0 ? (
            <li className="text-xs text-[#9D98BC] py-4 text-center">No playlists yet.</li>
          ) : (
            playlists.map((pl) => {
              const included = pl.trackIds.includes(track.id);
              return (
                <li key={pl.id}>
                  <button
                    type="button"
                    onClick={() => onToggleTrackInPlaylist(pl.id, track.id)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors ${
                      included
                        ? 'bg-[#FF455E]/15 text-white'
                        : 'bg-white/[0.04] hover:bg-white/[0.08] text-[#E6E4F2]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <ListMusic className="w-4 h-4 shrink-0 text-[#9D98BC]" />
                      <span className="text-sm font-medium truncate">{pl.name}</span>
                    </span>
                    <span className="shrink-0">
                      {included ? (
                        <Check className="w-4 h-4 text-[#FF455E]" />
                      ) : (
                        <span className="text-xs text-[#8E89AD] tabular-nums">{pl.trackIds.length}</span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCreateNew();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#FF8596] hover:bg-[#FF455E]/10 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Playlist</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
