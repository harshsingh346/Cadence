export type ViewMode =
  | 'home'
  | 'library'
  | 'albums'
  | 'artists'
  | 'playlists'
  | 'equalizer'
  | 'lyrics'
  | 'sleep-timer';

export type RepeatMode = 'off' | 'all' | 'one';

export type SortOption = 'recent' | 'title' | 'artist' | 'album' | 'duration';

export interface LyricLine {
  time: number | null;
  text: string;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  duration: number;
  year?: number;
  coverArt?: string;
  coverPalette: [string, string, string];
  coverPattern: 'vinyl' | 'prism' | 'waves' | 'horizon' | 'orbit' | 'prism-lines' | 'echo' | 'eclipse';
  source: 'builtin' | 'local';
  synthPreset?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  formatLabel?: string;
  playbackUnsupported?: boolean;
  addedAt: number;
  lyrics: string;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  accentPalette: [string, string];
  createdAt: number;
  updatedAt: number;
}

export interface EqPreset {
  id: string;
  name: string;
  gains: number[]; // 10 bands: -12 to +12 dB
  preamp: number; // -6 to +6 dB
  isCustom?: boolean;
}

export interface EqState {
  enabled: boolean;
  preamp: number;
  gains: number[];
  activePresetId: string;
  customPresets: EqPreset[];
}

export interface PlayedEntry {
  trackId: string;
  playedAt: number;
}

export interface SleepTimerState {
  active: boolean;
  paused: boolean;
  mode: 'duration' | 'end-of-track';
  totalSeconds: number;
  remainingSeconds: number;
  fadeOut: boolean;
  fadeDurationSeconds: number;
}

export interface AlbumGroup {
  name: string;
  artist: string;
  tracks: Track[];
  totalDuration: number;
  coverArt?: string;
  coverPalette: [string, string, string];
  coverPattern: Track['coverPattern'];
}

export interface ArtistGroup {
  name: string;
  tracks: Track[];
  albumCount: number;
  totalDuration: number;
  coverArt?: string;
  coverPalette: [string, string, string];
  coverPattern: Track['coverPattern'];
}

export const EQ_FREQUENCIES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

export const EQ_FREQUENCY_LABELS = [
  '32',
  '64',
  '125',
  '250',
  '500',
  '1k',
  '2k',
  '4k',
  '8k',
  '16k',
] as const;
