import { useEffect, useRef, useState } from 'react';
import { Edit3, FileText, Minus, Plus, Save, Upload, X } from 'lucide-react';
import type { Track } from '../types/music';
import type { AudioEngine } from '../utils/audioEngine';
import { formatTime, getActiveLyricIndex, parseLrcLyrics } from '../utils/musicLogic';
import { Artwork } from './Artwork';
import { LiveMusicWave } from './LiveMusicWave';

interface LyricsViewProps {
  currentTrack: Track | null;
  currentTime: number;
  isPlaying: boolean;
  audioEngineRef?: React.RefObject<AudioEngine | null>;
  onSeek: (time: number) => void;
  onSaveLyrics: (trackId: string, rawLyrics: string) => void;
}

export function LyricsView({
  currentTrack,
  currentTime,
  isPlaying,
  audioEngineRef,
  onSeek,
  onSaveLyrics,
}: LyricsViewProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [fontScale, setFontScale] = useState<'md' | 'lg' | 'xl'>('lg');
  const activeLineRef = useRef<HTMLButtonElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const lines = currentTrack ? parseLrcLyrics(currentTrack.lyrics) : [];
  const activeIdx = getActiveLyricIndex(lines, currentTime);
  const isSynced = lines.some((l) => l.time !== null);

  useEffect(() => {
    setEditing(false);
  }, [currentTrack?.id]);

  useEffect(() => {
    if (isPlaying && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeIdx, isPlaying]);

  if (!currentTrack) {
    return (
      <div className="glass-card glass-shine rounded-3xl p-12 text-center">
        <FileText className="w-8 h-8 text-[#8E89AD] mx-auto mb-3" />
        <p className="text-sm font-semibold text-white">No track selected</p>
        <p className="text-xs text-[#9D98BC] mt-1">Play a song to view synchronized lyrics.</p>
      </div>
    );
  }

  const handleOpenEdit = () => {
    setDraft(currentTrack.lyrics);
    setEditing(true);
  };

  const handleImportLrc = async (file: File | null) => {
    if (!file) return;
    const text = await file.text();
    setDraft(text);
    setEditing(true);
  };

  const sizeClasses =
    fontScale === 'xl'
      ? 'text-2xl sm:text-3xl leading-snug'
      : fontScale === 'md'
      ? 'text-lg sm:text-xl leading-relaxed'
      : 'text-xl sm:text-2xl leading-relaxed';

  return (
    <div className="flex flex-col gap-5 pb-4 h-full">
      {/* Track & Toolbar */}
      <div className="glass-card glass-shine flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <Artwork
            coverArt={currentTrack.coverArt}
            palette={currentTrack.coverPalette}
            pattern={currentTrack.coverPattern}
            alt={currentTrack.title}
            className="w-12 h-12"
            rounded="rounded-xl"
          />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-white truncate">{currentTrack.title}</h2>
            <p className="text-xs text-[#9D98BC] truncate">
              {currentTrack.artist} · {isSynced ? 'Synced LRC lyrics' : lines.length > 0 ? 'Plain lyrics' : 'No lyrics yet'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center bg-white/[0.06] rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => setFontScale((s) => (s === 'xl' ? 'lg' : 'md'))}
              disabled={fontScale === 'md'}
              aria-label="Decrease lyric text size"
              className="p-1.5 rounded-lg text-[#C8C4E0] hover:text-white disabled:opacity-30"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono text-[#9D98BC] px-1.5">Aa</span>
            <button
              type="button"
              onClick={() => setFontScale((s) => (s === 'md' ? 'lg' : 'xl'))}
              disabled={fontScale === 'xl'}
              aria-label="Increase lyric text size"
              className="p-1.5 rounded-lg text-[#C8C4E0] hover:text-white disabled:opacity-30"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".lrc,.txt"
            className="sr-only"
            onChange={(e) => {
              void handleImportLrc(e.target.files?.[0] ?? null);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-xs font-medium text-[#E6E4F2] transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Import .lrc</span>
          </button>
          <button
            type="button"
            onClick={() => (editing ? setEditing(false) : handleOpenEdit())}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF455E] hover:bg-[#FF5B71] text-xs font-semibold text-white transition-colors"
          >
            {editing ? <X className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
            <span>{editing ? 'Cancel' : 'Edit'}</span>
          </button>
        </div>
      </div>

      {/* Editor or Synchronized Lyrics Stage */}
      {editing ? (
        <div className="glass-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <label htmlFor="lyrics-editor-textarea" className="text-sm font-semibold text-white">
              Lyrics Editor (supports [mm:ss.xx] timestamps)
            </label>
          </div>
          <textarea
            id="lyrics-editor-textarea"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={12}
            placeholder="[00:00.00]Paste synced LRC lyrics or plain text here..."
            className="w-full rounded-2xl bg-[#100D22] border border-white/[0.1] p-4 font-mono text-sm text-[#F0EEF8] placeholder-[#7D789C] focus:outline-none focus:border-[#FF455E] resize-y leading-relaxed"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-medium text-[#E6E4F2]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveLyrics(currentTrack.id, draft);
                setEditing(false);
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#FF455E] hover:bg-[#FF5B71] text-xs font-semibold text-white"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Lyrics</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="glass-card rounded-3xl relative overflow-hidden min-h-[340px] max-h-[520px] flex flex-col">
          <div
            className="lyrics-ambient-glow absolute inset-0 pointer-events-none opacity-45"
            aria-hidden="true"
            style={{
              background: `radial-gradient(ellipse 80% 60% at 85% 15%, ${currentTrack.coverPalette[1]}88 0%, transparent 70%), radial-gradient(ellipse 70% 50% at 15% 85%, ${currentTrack.coverPalette[0]}44 0%, transparent 70%)`,
            }}
          />
          <div className="relative z-10 p-6 sm:p-10 overflow-y-auto flex-1 smooth-scroll" data-native-scroll="true">
            {lines.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center space-y-3">
                <FileText className="w-8 h-8 text-[#8E89AD]" />
                <p className="text-sm font-semibold text-white">No lyrics added for this song</p>
                <p className="text-xs text-[#9D98BC] max-w-sm">
                  Paste plain or timestamped LRC lyrics, or import an .lrc file from your device.
                </p>
                <button
                  type="button"
                  onClick={handleOpenEdit}
                  className="px-4 py-2 rounded-xl bg-[#FF455E] text-white text-xs font-semibold"
                >
                  Add Lyrics
                </button>
              </div>
            ) : (
              <div className="space-y-4 max-w-2xl mx-auto">
                {lines.map((line, idx) => {
                  const isActive = idx === activeIdx;
                  const isPast = activeIdx >= 0 && idx < activeIdx;
                  return (
                    <button
                      key={`${idx}-${line.time ?? 'plain'}`}
                      ref={isActive ? activeLineRef : undefined}
                      type="button"
                      disabled={line.time === null}
                      onClick={() => {
                        if (line.time !== null) onSeek(line.time);
                      }}
                      className={`w-full text-left flex items-baseline gap-4 rounded-xl px-3 py-1.5 transition-all duration-200 ${
                        line.time !== null ? 'cursor-pointer hover:bg-white/[0.05]' : 'cursor-default'
                      } ${
                        isActive
                          ? 'text-white font-bold scale-[1.01]'
                          : isPast
                          ? 'text-[#8E89AD]'
                          : isSynced
                          ? 'text-[#B4B0D0]/70'
                          : 'text-[#EAE7F5]'
                      }`}
                    >
                      {isSynced && (
                        <span
                          className={`font-mono text-[11px] tabular-nums shrink-0 w-10 ${
                            isActive ? 'text-[#FF8596]' : 'text-[#6D6889]'
                          }`}
                        >
                          {line.time !== null ? formatTime(line.time) : ''}
                        </span>
                      )}
                      <span className={sizeClasses}>{line.text}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <LiveMusicWave
            isPlaying={isPlaying}
            audioEngineRef={audioEngineRef}
            variant="ribbon"
            height={52}
            intensity={0.85}
            className="absolute inset-x-0 bottom-0 z-0 opacity-70"
          />
        </div>
      )}
    </div>
  );
}
