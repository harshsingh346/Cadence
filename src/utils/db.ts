import type { EqState, PlayedEntry, Playlist, Track } from '../types/music';
import { BUILTIN_EQ_PRESETS } from './musicLogic';

const DB_NAME = 'cadence_music_db';
const DB_VERSION = 1;
const STORE_AUDIO = 'audio_files';
const STORE_TRACKS = 'local_tracks';

const STORAGE_KEYS = {
  playlists: 'cadence_playlists_v1',
  favorites: 'cadence_favorites_v1',
  played: 'cadence_played_v1',
  eq: 'cadence_eq_v1',
  volume: 'cadence_volume_v1',
  customLyrics: 'cadence_lyrics_v1',
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_AUDIO)) {
        db.createObjectStore(STORE_AUDIO);
      }
      if (!db.objectStoreNames.contains(STORE_TRACKS)) {
        db.createObjectStore(STORE_TRACKS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveLocalTrack(track: Track, blob: Blob): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_TRACKS, STORE_AUDIO], 'readwrite');
      tx.objectStore(STORE_TRACKS).put(track);
      tx.objectStore(STORE_AUDIO).put(blob, track.id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Session-only fallback if IndexedDB quota is reached
  }
}

export async function updateLocalTrackMeta(track: Track): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_TRACKS], 'readwrite');
      tx.objectStore(STORE_TRACKS).put(track);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}

export async function getAllLocalTracks(): Promise<Track[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<Track[]>((resolve, reject) => {
      const tx = db.transaction([STORE_TRACKS], 'readonly');
      const req = tx.objectStore(STORE_TRACKS).getAll();
      req.onsuccess = () => resolve((req.result as Track[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows;
  } catch {
    return [];
  }
}

export async function getLocalAudioBlob(trackId: string): Promise<Blob | null> {
  try {
    const db = await openDb();
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction([STORE_AUDIO], 'readonly');
      const req = tx.objectStore(STORE_AUDIO).get(trackId);
      req.onsuccess = () => resolve((req.result as Blob) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return blob;
  } catch {
    return null;
  }
}

export async function deleteLocalTrack(trackId: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_TRACKS, STORE_AUDIO], 'readwrite');
      tx.objectStore(STORE_TRACKS).delete(trackId);
      tx.objectStore(STORE_AUDIO).delete(trackId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}

export function loadPlaylists(fallback: Playlist[]): Playlist[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.playlists);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function savePlaylists(playlists: Playlist[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.playlists, JSON.stringify(playlists));
  } catch {
    // Ignore storage errors
  }
}

export function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.favorites);
    if (!raw) return ['track-1', 'track-3'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

export function loadPlayedHistory(fallback: PlayedEntry[]): PlayedEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.played);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function savePlayedHistory(history: PlayedEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.played, JSON.stringify(history.slice(0, 30)));
  } catch {
    // Ignore
  }
}

export const DEFAULT_EQ_STATE: EqState = {
  enabled: true,
  preamp: 0,
  gains: [...BUILTIN_EQ_PRESETS[0].gains],
  activePresetId: 'flat',
  customPresets: [],
};

export function loadEqState(): EqState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.eq);
    if (!raw) return DEFAULT_EQ_STATE;
    const parsed = JSON.parse(raw) as Partial<EqState>;
    if (!Array.isArray(parsed.gains) || parsed.gains.length !== 10) return DEFAULT_EQ_STATE;
    return {
      enabled: parsed.enabled ?? true,
      preamp: typeof parsed.preamp === 'number' ? parsed.preamp : 0,
      gains: parsed.gains.map((n) => (Number.isFinite(n) ? n : 0)),
      activePresetId: parsed.activePresetId ?? 'flat',
      customPresets: Array.isArray(parsed.customPresets) ? parsed.customPresets : [],
    };
  } catch {
    return DEFAULT_EQ_STATE;
  }
}

export function saveEqState(eq: EqState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.eq, JSON.stringify(eq));
  } catch {
    // Ignore
  }
}

export function loadVolume(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.volume);
    if (!raw) return 0.78;
    const val = Number(raw);
    return Number.isFinite(val) ? Math.max(0, Math.min(1, val)) : 0.78;
  } catch {
    return 0.78;
  }
}

export function saveVolume(volume: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.volume, String(volume));
  } catch {
    // Ignore
  }
}

export function loadCustomLyrics(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.customLyrics);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCustomLyrics(map: Record<string, string>): void {
  try {
    localStorage.setItem(STORAGE_KEYS.customLyrics, JSON.stringify(map));
  } catch {
    // Ignore
  }
}
