import type {
  AlbumGroup,
  ArtistGroup,
  EqPreset,
  LyricLine,
  RepeatMode,
  SortOption,
  Track,
} from '../types/music';

export const BUILTIN_EQ_PRESETS: EqPreset[] = [
  { id: 'flat', name: 'Flat', gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], preamp: 0 },
  { id: 'bass-boost', name: 'Bass Boost', gains: [6, 5.5, 4, 2, 0, 0, 0, 1, 2, 2], preamp: -1.5 },
  { id: 'vocal', name: 'Vocal', gains: [-2, -1.5, 0, 2, 4, 4, 3, 1.5, 0, -1], preamp: 0 },
  { id: 'acoustic', name: 'Acoustic', gains: [3, 2.5, 1.5, 0, 1, 1.5, 2.5, 3, 2.5, 1.5], preamp: -0.5 },
  { id: 'electronic', name: 'Electronic', gains: [5, 4, 1.5, 0, -1.5, 1, 2, 3.5, 4.5, 4.5], preamp: -1 },
  { id: 'jazz', name: 'Jazz', gains: [3.5, 2.5, 1.5, 1, -1, -1, 0, 1.5, 2.5, 3], preamp: -0.5 },
  { id: 'rock', name: 'Rock', gains: [4.5, 3.5, 2, 0, -1, 0, 2, 3.5, 4, 3.5], preamp: -1 },
  { id: 'late-night', name: 'Late Night', gains: [2.5, 2, 1, 0, -0.5, -1, -1.5, -2.5, -3, -3.5], preamp: 0 },
];

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatSleepCountdown(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00';
  const total = Math.ceil(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function formatRelativeTime(timestampMs: number, nowMs: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Yesterday';
  return `${diffDay} days ago`;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatTotalDuration(seconds: number): string {
  const totalMins = Math.round(seconds / 60);
  if (totalMins < 60) return `${totalMins} min`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
}

export function parseLrcLyrics(raw: string): LyricLine[] {
  if (!raw || !raw.trim()) return [];
  const rawLines = raw.split(/\r?\n/);
  const timed: LyricLine[] = [];
  const plain: LyricLine[] = [];
  const tagRegex = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Skip metadata tags like [ar:Artist], [ti:Title], [al:Album]
    if (/^\[(ar|ti|al|by|offset|length):.*\]$/i.test(trimmed)) continue;

    const matches = [...trimmed.matchAll(tagRegex)];
    if (matches.length > 0) {
      const text = trimmed.replace(tagRegex, '').trim();
      if (!text) continue;
      for (const m of matches) {
        const mins = Number(m[1]);
        const secs = Number(m[2]);
        let ms = 0;
        if (m[3]) {
          ms = m[3].length === 1 ? Number(m[3]) * 100 : m[3].length === 2 ? Number(m[3]) * 10 : Number(m[3]);
        }
        timed.push({ time: mins * 60 + secs + ms / 1000, text });
      }
    } else {
      plain.push({ time: null, text: trimmed });
    }
  }

  if (timed.length > 0) {
    timed.sort((a, b) => (a.time ?? 0) - (b.time ?? 0));
    return timed;
  }
  return plain;
}

export function getActiveLyricIndex(lines: LyricLine[], currentTime: number): number {
  if (lines.length === 0) return -1;
  if (lines[0].time === null) return -1;
  let active = -1;
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].time;
    if (t !== null && currentTime >= t - 0.15) {
      active = i;
    } else if (t !== null && t > currentTime) {
      break;
    }
  }
  return active;
}

export function filterAndSortTracks(
  tracks: Track[],
  query: string,
  genre: string,
  sortBy: SortOption = 'recent'
): Track[] {
  const q = query.trim().toLowerCase();
  const g = genre.trim().toLowerCase();

  const filtered = tracks.filter((track) => {
    const matchesGenre = !g || g === 'all' || track.genre.toLowerCase() === g;
    if (!matchesGenre) return false;
    if (!q) return true;
    return (
      track.title.toLowerCase().includes(q) ||
      track.artist.toLowerCase().includes(q) ||
      track.album.toLowerCase().includes(q) ||
      track.genre.toLowerCase().includes(q)
    );
  });

  const sorted = [...filtered];
  switch (sortBy) {
    case 'title':
      sorted.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case 'artist':
      sorted.sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title));
      break;
    case 'album':
      sorted.sort((a, b) => a.album.localeCompare(b.album) || a.title.localeCompare(b.title));
      break;
    case 'duration':
      sorted.sort((a, b) => b.duration - a.duration);
      break;
    case 'recent':
    default:
      sorted.sort((a, b) => b.addedAt - a.addedAt);
      break;
  }
  return sorted;
}

export function getNextTrackIndex(
  currentIndex: number,
  length: number,
  shuffle: boolean,
  repeatMode: RepeatMode,
  direction: 1 | -1,
  randomValue: number = Math.random()
): number | null {
  if (length <= 0) return null;
  if (length === 1) {
    return repeatMode === 'off' && direction === 1 ? null : 0;
  }
  if (shuffle && direction === 1) {
    const offset = 1 + Math.floor(Math.max(0, Math.min(0.9999, randomValue)) * (length - 1));
    return (Math.max(0, currentIndex) + offset) % length;
  }

  const next = currentIndex + direction;
  if (next >= length) {
    return repeatMode === 'all' ? 0 : null;
  }
  if (next < 0) {
    return repeatMode === 'all' ? length - 1 : 0;
  }
  return next;
}

export function calculateFadeMultiplier(
  remainingSeconds: number,
  fadeDurationSeconds: number,
  enabled: boolean
): number {
  if (!enabled || fadeDurationSeconds <= 0) return 1;
  if (remainingSeconds >= fadeDurationSeconds) return 1;
  if (remainingSeconds <= 0) return 0;
  // Equal-power-like gentle fade curve
  const ratio = remainingSeconds / fadeDurationSeconds;
  return Math.max(0, Math.min(1, ratio * ratio));
}

export function parseAudioFilename(filename: string): { title: string; artist: string } {
  const withoutExt = filename.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim();
  // Strip leading track numbers like "01 - " or "03. "
  const cleaned = withoutExt.replace(/^\d{1,3}\s*[-.)]\s*/, '').trim();
  const separators = [' - ', ' – ', ' — '];
  for (const sep of separators) {
    const idx = cleaned.indexOf(sep);
    if (idx > 0 && idx < cleaned.length - sep.length) {
      const artist = cleaned.slice(0, idx).trim();
      const title = cleaned.slice(idx + sep.length).trim();
      if (artist && title) {
        return { artist, title };
      }
    }
  }
  return { artist: 'Unknown Artist', title: cleaned || 'Untitled Track' };
}

export function groupByAlbum(tracks: Track[]): AlbumGroup[] {
  const map = new Map<string, AlbumGroup>();
  for (const t of tracks) {
    const key = `${t.album.toLowerCase()}::${t.artist.toLowerCase()}`;
    const existing = map.get(key);
    if (existing) {
      existing.tracks.push(t);
      existing.totalDuration += t.duration;
      if (!existing.coverArt && t.coverArt) existing.coverArt = t.coverArt;
    } else {
      map.set(key, {
        name: t.album || 'Single',
        artist: t.artist,
        tracks: [t],
        totalDuration: t.duration,
        coverArt: t.coverArt,
        coverPalette: t.coverPalette,
        coverPattern: t.coverPattern,
      });
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function groupByArtist(tracks: Track[]): ArtistGroup[] {
  const map = new Map<string, ArtistGroup & { albums: Set<string> }>();
  for (const t of tracks) {
    const key = t.artist.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.tracks.push(t);
      existing.totalDuration += t.duration;
      existing.albums.add(t.album.toLowerCase());
      existing.albumCount = existing.albums.size;
      if (!existing.coverArt && t.coverArt) existing.coverArt = t.coverArt;
    } else {
      map.set(key, {
        name: t.artist,
        tracks: [t],
        albumCount: 1,
        albums: new Set([t.album.toLowerCase()]),
        totalDuration: t.duration,
        coverArt: t.coverArt,
        coverPalette: t.coverPalette,
        coverPattern: t.coverPattern,
      });
    }
  }
  return [...map.values()]
    .map(({ albums: _albums, ...group }) => group)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function buildEqCurvePath(
  gains: number[],
  width: number,
  height: number,
  paddingX: number = 16,
  paddingY: number = 16
): { path: string; areaPath: string; points: Array<{ x: number; y: number }> } {
  const usableW = Math.max(1, width - paddingX * 2);
  const usableH = Math.max(1, height - paddingY * 2);
  const midY = paddingY + usableH / 2;

  const points = gains.map((g, idx) => {
    const clamped = Math.max(-12, Math.min(12, g));
    const x = paddingX + (gains.length > 1 ? (idx / (gains.length - 1)) * usableW : usableW / 2);
    const y = midY - (clamped / 12) * (usableH / 2);
    return { x, y };
  });

  if (points.length === 0) {
    return { path: '', areaPath: '', points: [] };
  }

  let path = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    path += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }

  const bottomY = (height - paddingY).toFixed(1);
  const areaPath = `${path} L ${points[points.length - 1].x.toFixed(1)} ${bottomY} L ${points[0].x.toFixed(1)} ${bottomY} Z`;
  return { path, areaPath, points };
}
