export type AppTheme = 'aurora' | 'noir-green' | 'noir-navy' | 'noir-cream' | 'noir-lime';

export const THEME_STORAGE_KEY = 'cadence_theme_v1';

export interface ThemeDefinition {
  id: AppTheme;
  label: string;
  shortLabel: string;
  description: string;
  isNoir: boolean;
  swatchPrimary: string;
  swatchAccent: string;
  metaThemeColor: string;
  /** Canvas RGB/Hex colors for waves & FFT spectrum visualizers */
  waveRibbonStops: [string, string, string, string, string];
  waveShadow: string;
  waveBarsStops: [string, string, string];
  heroBarTop: string;
  heroBarBottom: string;
  eqBarOnTop: string;
  eqBarOnBottom: string;
  eqBarOffTop: string;
  eqBarOffBottom: string;
  /** Preloader ambient backdrop & glow */
  preloaderBg: string;
  preloaderGlow: string;
  preloaderRing1: string;
  preloaderRing2: string;
  /** Ambient blurred background orbs */
  orbA: string;
  orbB: string;
  orbC: string;
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'aurora',
    label: 'Aurora Glass',
    shortLabel: 'Aurora',
    description: 'Coral, violet & sky glass',
    isNoir: false,
    swatchPrimary: '#1a103c',
    swatchAccent: '#FF455E',
    metaThemeColor: '#110E24',
    waveRibbonStops: [
      'rgba(255, 95, 117, 0.15)',
      'rgba(255, 95, 117, 0.92)',
      'rgba(217, 70, 239, 0.95)',
      'rgba(56, 189, 248, 0.92)',
      'rgba(56, 189, 248, 0.12)',
    ],
    waveShadow: '#D946EF',
    waveBarsStops: ['#FF5F75', '#D946EF', '#38BDF8'],
    heroBarTop: 'rgba(255, 255, 255, 0.55)',
    heroBarBottom: 'rgba(255, 69, 94, 0.2)',
    eqBarOnTop: 'rgba(255,69,94,0.68)',
    eqBarOnBottom: 'rgba(124,58,237,0.18)',
    eqBarOffTop: 'rgba(148,143,178,0.35)',
    eqBarOffBottom: 'rgba(148,143,178,0.08)',
    preloaderBg:
      'radial-gradient(ellipse 62% 56% at 24% 20%, rgba(255,69,94,0.32) 0%, transparent 66%), radial-gradient(ellipse 58% 58% at 78% 74%, rgba(124,58,237,0.36) 0%, transparent 68%), radial-gradient(ellipse 46% 42% at 64% 26%, rgba(56,189,248,0.2) 0%, transparent 68%), #070512',
    preloaderGlow: 'linear-gradient(135deg, #FF455E 0%, #D946EF 50%, #38BDF8 100%)',
    preloaderRing1: 'rgba(255, 255, 255, 0.14)',
    preloaderRing2: 'rgba(217, 70, 239, 0.18)',
    orbA: 'radial-gradient(circle, #FF455E 0%, transparent 72%)',
    orbB: 'radial-gradient(circle, #7C3AED 0%, transparent 70%)',
    orbC: 'radial-gradient(circle, #38BDF8 0%, transparent 70%)',
  },
  {
    id: 'noir-green',
    label: 'Black & Green',
    shortLabel: 'Black & Green',
    description: '70/30 obsidian & emerald',
    isNoir: true,
    swatchPrimary: '#000000',
    swatchAccent: '#22C55E',
    metaThemeColor: '#000000',
    waveRibbonStops: [
      'rgba(16, 185, 129, 0.18)',
      'rgba(34, 197, 94, 0.92)',
      'rgba(74, 222, 128, 0.95)',
      'rgba(16, 185, 129, 0.9)',
      'rgba(5, 150, 105, 0.12)',
    ],
    waveShadow: '#22C55E',
    waveBarsStops: ['#10B981', '#22C55E', '#4ADE80'],
    heroBarTop: 'rgba(134, 239, 172, 0.58)',
    heroBarBottom: 'rgba(16, 185, 129, 0.16)',
    eqBarOnTop: 'rgba(34,197,94,0.72)',
    eqBarOnBottom: 'rgba(5,150,105,0.16)',
    eqBarOffTop: 'rgba(134,239,172,0.28)',
    eqBarOffBottom: 'rgba(16,185,129,0.06)',
    preloaderBg:
      'radial-gradient(ellipse 42% 38% at 74% 28%, rgba(22,163,74,0.34) 0%, transparent 62%), radial-gradient(ellipse 38% 34% at 26% 74%, rgba(16,185,129,0.22) 0%, transparent 66%), #000000',
    preloaderGlow: 'linear-gradient(135deg, #059669 0%, #22C55E 55%, #4ADE80 100%)',
    preloaderRing1: 'rgba(74, 222, 128, 0.2)',
    preloaderRing2: 'rgba(34, 197, 94, 0.26)',
    orbA: 'radial-gradient(circle, #16A34A 0%, transparent 66%)',
    orbB: 'radial-gradient(circle, #22C55E 0%, transparent 64%)',
    orbC: 'radial-gradient(circle, #10B981 0%, transparent 65%)',
  },
  {
    id: 'noir-navy',
    label: 'Black & Navy Blue',
    shortLabel: 'Black & Navy',
    description: '70/30 obsidian & deep navy',
    isNoir: true,
    swatchPrimary: '#000000',
    swatchAccent: '#3B82F6',
    metaThemeColor: '#000000',
    waveRibbonStops: [
      'rgba(30, 58, 138, 0.22)',
      'rgba(37, 99, 235, 0.92)',
      'rgba(96, 165, 250, 0.95)',
      'rgba(59, 130, 246, 0.9)',
      'rgba(29, 78, 216, 0.14)',
    ],
    waveShadow: '#3B82F6',
    waveBarsStops: ['#1D4ED8', '#3B82F6', '#93C5FD'],
    heroBarTop: 'rgba(147, 197, 253, 0.6)',
    heroBarBottom: 'rgba(30, 64, 175, 0.2)',
    eqBarOnTop: 'rgba(59,130,246,0.78)',
    eqBarOnBottom: 'rgba(30,58,138,0.2)',
    eqBarOffTop: 'rgba(147,197,253,0.26)',
    eqBarOffBottom: 'rgba(30,58,138,0.08)',
    preloaderBg:
      'radial-gradient(ellipse 44% 40% at 74% 28%, rgba(37,99,235,0.42) 0%, transparent 64%), radial-gradient(ellipse 40% 36% at 26% 74%, rgba(30,58,138,0.34) 0%, transparent 68%), #000000',
    preloaderGlow: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 55%, #60A5FA 100%)',
    preloaderRing1: 'rgba(96, 165, 250, 0.22)',
    preloaderRing2: 'rgba(37, 99, 235, 0.28)',
    orbA: 'radial-gradient(circle, #1E40AF 0%, transparent 66%)',
    orbB: 'radial-gradient(circle, #2563EB 0%, transparent 64%)',
    orbC: 'radial-gradient(circle, #1D4ED8 0%, transparent 65%)',
  },
  {
    id: 'noir-cream',
    label: 'Black & Cream',
    shortLabel: 'Black & Cream',
    description: '70/30 obsidian & warm cream',
    isNoir: true,
    swatchPrimary: '#000000',
    swatchAccent: '#E8D5B7',
    metaThemeColor: '#000000',
    waveRibbonStops: [
      'rgba(180, 155, 118, 0.2)',
      'rgba(214, 195, 165, 0.9)',
      'rgba(245, 235, 221, 0.96)',
      'rgba(232, 213, 183, 0.88)',
      'rgba(168, 143, 108, 0.14)',
    ],
    waveShadow: '#E8D5B7',
    waveBarsStops: ['#C4AE8D', '#E8D5B7', '#FAF3E7'],
    heroBarTop: 'rgba(245, 235, 221, 0.62)',
    heroBarBottom: 'rgba(180, 155, 118, 0.18)',
    eqBarOnTop: 'rgba(232,213,183,0.78)',
    eqBarOnBottom: 'rgba(168,143,108,0.16)',
    eqBarOffTop: 'rgba(232,213,183,0.28)',
    eqBarOffBottom: 'rgba(168,143,108,0.06)',
    preloaderBg:
      'radial-gradient(ellipse 42% 38% at 74% 28%, rgba(232,213,183,0.28) 0%, transparent 62%), radial-gradient(ellipse 38% 34% at 26% 74%, rgba(196,174,141,0.2) 0%, transparent 66%), #000000',
    preloaderGlow: 'linear-gradient(135deg, #A88F6C 0%, #E8D5B7 55%, #FAF3E7 100%)',
    preloaderRing1: 'rgba(245, 235, 221, 0.22)',
    preloaderRing2: 'rgba(232, 213, 183, 0.24)',
    orbA: 'radial-gradient(circle, #C4AE8D 0%, transparent 66%)',
    orbB: 'radial-gradient(circle, #E8D5B7 0%, transparent 64%)',
    orbC: 'radial-gradient(circle, #A88F6C 0%, transparent 65%)',
  },
  {
    id: 'noir-lime',
    label: 'Black & Lime Green',
    shortLabel: 'Black & Lime',
    description: '70/30 obsidian & electric lime',
    isNoir: true,
    swatchPrimary: '#000000',
    swatchAccent: '#84CC16',
    metaThemeColor: '#000000',
    waveRibbonStops: [
      'rgba(101, 163, 13, 0.2)',
      'rgba(132, 204, 22, 0.92)',
      'rgba(190, 242, 100, 0.96)',
      'rgba(163, 230, 53, 0.9)',
      'rgba(77, 124, 15, 0.14)',
    ],
    waveShadow: '#84CC16',
    waveBarsStops: ['#65A30D', '#84CC16', '#BEF264'],
    heroBarTop: 'rgba(190, 242, 100, 0.6)',
    heroBarBottom: 'rgba(101, 163, 13, 0.18)',
    eqBarOnTop: 'rgba(132,204,22,0.78)',
    eqBarOnBottom: 'rgba(77,124,15,0.16)',
    eqBarOffTop: 'rgba(190,242,100,0.28)',
    eqBarOffBottom: 'rgba(101,163,13,0.06)',
    preloaderBg:
      'radial-gradient(ellipse 42% 38% at 74% 28%, rgba(132,204,22,0.34) 0%, transparent 62%), radial-gradient(ellipse 38% 34% at 26% 74%, rgba(101,163,13,0.24) 0%, transparent 66%), #000000',
    preloaderGlow: 'linear-gradient(135deg, #4D7C0F 0%, #84CC16 55%, #BEF264 100%)',
    preloaderRing1: 'rgba(190, 242, 100, 0.22)',
    preloaderRing2: 'rgba(132, 204, 22, 0.28)',
    orbA: 'radial-gradient(circle, #65A30D 0%, transparent 66%)',
    orbB: 'radial-gradient(circle, #84CC16 0%, transparent 64%)',
    orbC: 'radial-gradient(circle, #4D7C0F 0%, transparent 65%)',
  },
];

const THEME_MAP = new Map<AppTheme, ThemeDefinition>(THEMES.map((t) => [t.id, t]));

export function isValidTheme(val: unknown): val is AppTheme {
  return typeof val === 'string' && THEME_MAP.has(val as AppTheme);
}

export function getThemeDefinition(id: string | undefined | null): ThemeDefinition {
  if (id && THEME_MAP.has(id as AppTheme)) {
    return THEME_MAP.get(id as AppTheme)!;
  }
  return THEMES[0];
}

export function getSavedTheme(): AppTheme {
  if (typeof window === 'undefined') return 'aurora';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isValidTheme(raw) ? raw : 'aurora';
  } catch {
    return 'aurora';
  }
}

export function getActiveDocumentTheme(): ThemeDefinition {
  if (typeof document === 'undefined') return THEMES[0];
  const attr = document.documentElement.dataset.theme;
  if (isValidTheme(attr)) return getThemeDefinition(attr);
  return getThemeDefinition(getSavedTheme());
}
