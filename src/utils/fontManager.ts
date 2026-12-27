export interface FontPreset {
  id: string;
  label: string;
  description: string;
  displayFamily: string;
  sansFamily: string;
  previewSample: string;
}

export interface CustomFontEntry {
  id: string;
  name: string;
  familyName: string;
  fileName: string;
  fileSize: number;
  addedAt: number;
}

export interface FontPreference {
  activeId: string; // preset id or custom font id
  isCustom: boolean;
}

const FONT_PREF_KEY = 'cadence_font_preference_v1';
const FONT_DB_NAME = 'cadence_fonts_db';
const FONT_STORE_NAME = 'custom_fonts';

export const UNIVERSAL_SCRIPT_FALLBACK =
  '"Noto Sans", "Noto Sans Arabic", "Noto Sans Devanagari", "Noto Sans Bengali", "Noto Sans Hebrew", "Noto Sans Thai", "Noto Sans JP", "Noto Sans KR", "Noto Sans SC", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

export const FONT_PRESETS: FontPreset[] = [
  {
    id: 'default',
    label: 'Cadence Default',
    description: 'Plus Jakarta Sans + Manrope',
    displayFamily: '"Plus Jakarta Sans"',
    sansFamily: '"Manrope"',
    previewSample: 'Afterglow Avenue · 03:24',
  },
  {
    id: 'inter',
    label: 'Inter',
    description: 'Crisp modern studio sans',
    displayFamily: '"Inter"',
    sansFamily: '"Inter"',
    previewSample: 'Afterglow Avenue · 03:24',
  },
  {
    id: 'poppins',
    label: 'Poppins',
    description: 'Balanced geometric roundness',
    displayFamily: '"Poppins"',
    sansFamily: '"Poppins"',
    previewSample: 'Afterglow Avenue · 03:24',
  },
  {
    id: 'space-grotesk',
    label: 'Space Grotesk',
    description: 'Technical futuristic edge',
    displayFamily: '"Space Grotesk"',
    sansFamily: '"Space Grotesk"',
    previewSample: 'Afterglow Avenue · 03:24',
  },
  {
    id: 'nunito',
    label: 'Nunito',
    description: 'Soft friendly rounded forms',
    displayFamily: '"Nunito"',
    sansFamily: '"Nunito"',
    previewSample: 'Afterglow Avenue · 03:24',
  },
  {
    id: 'playfair',
    label: 'Playfair Display',
    description: 'Editorial serif headlines',
    displayFamily: '"Playfair Display"',
    sansFamily: '"Manrope"',
    previewSample: 'Afterglow Avenue · 03:24',
  },
  {
    id: 'jetbrains',
    label: 'JetBrains Mono',
    description: 'Minimal audiophile monospace',
    displayFamily: '"JetBrains Mono"',
    sansFamily: '"JetBrains Mono"',
    previewSample: 'Afterglow Avenue · 03:24',
  },
  {
    id: 'universal',
    label: 'Universal (Noto)',
    description: 'Full multi-script clarity',
    displayFamily: '"Noto Sans"',
    sansFamily: '"Noto Sans"',
    previewSample: '音楽 · संगीत · موسيقى · Музыка',
  },
  {
    id: 'system',
    label: 'Device System',
    description: 'Native OS typography',
    displayFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI"',
    sansFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI"',
    previewSample: 'Afterglow Avenue · 03:24',
  },
];

export const ACCEPTED_FONT_ATTR = '.ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2';

export function isSupportedFontFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return (
    name.endsWith('.ttf') ||
    name.endsWith('.otf') ||
    name.endsWith('.woff') ||
    name.endsWith('.woff2') ||
    file.type.startsWith('font/')
  );
}

export function cleanFontDisplayName(fileName: string): string {
  return fileName
    .replace(/\.(ttf|otf|woff2?)$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || 'Custom Font';
}

export function loadFontPreference(): FontPreference {
  try {
    const raw = localStorage.getItem(FONT_PREF_KEY);
    if (!raw) return { activeId: 'default', isCustom: false };
    const parsed = JSON.parse(raw) as Partial<FontPreference>;
    if (typeof parsed.activeId === 'string') {
      return { activeId: parsed.activeId, isCustom: Boolean(parsed.isCustom) };
    }
  } catch {
    // Ignore storage errors
  }
  return { activeId: 'default', isCustom: false };
}

export function saveFontPreference(pref: FontPreference): void {
  try {
    localStorage.setItem(FONT_PREF_KEY, JSON.stringify(pref));
  } catch {
    // Ignore storage errors
  }
}

export function applyFontFamilies(displayFamily: string, sansFamily: string): void {
  const root = document.documentElement;
  root.style.setProperty('--app-font-display', `${displayFamily}, ${UNIVERSAL_SCRIPT_FALLBACK}`);
  root.style.setProperty('--app-font-sans', `${sansFamily}, ${UNIVERSAL_SCRIPT_FALLBACK}`);
}

export function applyPresetFont(presetId: string): FontPreset {
  const preset = FONT_PRESETS.find((p) => p.id === presetId) ?? FONT_PRESETS[0];
  applyFontFamilies(preset.displayFamily, preset.sansFamily);
  return preset;
}

// IndexedDB for storing custom uploaded font binaries (.ttf, .otf, .woff, .woff2)
function openFontDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(FONT_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(FONT_STORE_NAME)) {
        db.createObjectStore(FONT_STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

interface StoredFontRecord extends CustomFontEntry {
  buffer: ArrayBuffer;
}

export async function saveCustomFontFile(file: File): Promise<CustomFontEntry> {
  const buffer = await file.arrayBuffer();
  const id = `font-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const name = cleanFontDisplayName(file.name);
  const familyName = `CadenceCustom_${id.replace(/[^a-zA-Z0-9]/g, '_')}`;

  // Register via FontFace API immediately to validate the font file
  const face = new FontFace(familyName, buffer.slice(0));
  const loaded = await face.load();
  document.fonts.add(loaded);

  const entry: CustomFontEntry = {
    id,
    name,
    familyName,
    fileName: file.name,
    fileSize: file.size,
    addedAt: Date.now(),
  };

  try {
    const db = await openFontDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(FONT_STORE_NAME, 'readwrite');
      tx.objectStore(FONT_STORE_NAME).put({ ...entry, buffer } satisfies StoredFontRecord);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Even if IndexedDB is blocked, font remains active for the current session
  }

  return entry;
}

export async function getAllCustomFonts(): Promise<CustomFontEntry[]> {
  try {
    const db = await openFontDb();
    const records = await new Promise<StoredFontRecord[]>((resolve, reject) => {
      const tx = db.transaction(FONT_STORE_NAME, 'readonly');
      const req = tx.objectStore(FONT_STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredFontRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });

    const entries: CustomFontEntry[] = [];
    for (const rec of records) {
      try {
        const alreadyLoaded = Array.from(document.fonts).some(
          (f) => f.family.replace(/['"]/g, '') === rec.familyName
        );
        if (!alreadyLoaded && rec.buffer) {
          const face = new FontFace(rec.familyName, rec.buffer.slice(0));
          const loaded = await face.load();
          document.fonts.add(loaded);
        }
        entries.push({
          id: rec.id,
          name: rec.name,
          familyName: rec.familyName,
          fileName: rec.fileName,
          fileSize: rec.fileSize,
          addedAt: rec.addedAt,
        });
      } catch {
        // Skip corrupted font records
      }
    }
    return entries.sort((a, b) => b.addedAt - a.addedAt);
  } catch {
    return [];
  }
}

export async function deleteCustomFont(id: string): Promise<void> {
  try {
    const db = await openFontDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(FONT_STORE_NAME, 'readwrite');
      tx.objectStore(FONT_STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage errors
  }
}
