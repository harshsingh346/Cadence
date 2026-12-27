import type { PlayedEntry, Playlist, Track } from '../types/music';

const BASE_TIME = Date.now();

export const SEED_TRACKS: Track[] = [
  {
    id: 'track-1',
    title: 'Afterglow Avenue',
    artist: 'Maren Solis',
    album: 'Velvet Hours',
    genre: 'Indie Pop',
    duration: 28,
    year: 2025,
    coverPalette: ['#FF455E', '#6B21A8', '#1A1033'],
    coverPattern: 'prism',
    source: 'builtin',
    synthPreset: 'midnight',
    addedAt: BASE_TIME - 1000 * 60 * 60 * 24 * 1,
    lyrics: `[00:00.00]City lights melt across the avenue
[00:04.00]Every shadow turns a quiet shade of blue
[00:08.50]Hold the rhythm steady while the night moves slow
[00:13.00]We leave the noise behind beneath the stereo glow
[00:17.50]Soft horizons drifting past the windowpane
[00:22.00]Just the echo of a melody inside the rain`,
  },
  {
    id: 'track-2',
    title: 'Glass Harbor',
    artist: 'Kieran Hale',
    album: 'Late Tides',
    genre: 'Ambient',
    duration: 30,
    year: 2024,
    coverPalette: ['#38BDF8', '#4338CA', '#0F172A'],
    coverPattern: 'waves',
    source: 'builtin',
    synthPreset: 'ambient',
    addedAt: BASE_TIME - 1000 * 60 * 60 * 24 * 2,
    lyrics: `[00:00.00]Lanterns float above the quiet harbor line
[00:05.00]Silver ripples bend the edge of passing time
[00:10.00]Breathe in slowly as the tide begins to fall
[00:15.50]Distant foghorns answer softly down the hall
[00:20.50]Every wave remembers where the sky has been
[00:25.00]Stillness settles deep beneath the evening wind`,
  },
  {
    id: 'track-3',
    title: 'Cedar & Strings',
    artist: 'Nora Lind',
    album: 'Morning Sketches',
    genre: 'Acoustic',
    duration: 26,
    year: 2025,
    coverPalette: ['#F59E0B', '#9A3412', '#1C1917'],
    coverPattern: 'horizon',
    source: 'builtin',
    synthPreset: 'acoustic',
    addedAt: BASE_TIME - 1000 * 60 * 60 * 24 * 3,
    lyrics: `[00:00.00]Sunlight pours across the wooden window sill
[00:04.20]Open chords are ringing while the house is still
[00:08.60]Coffee steam is rising like a quiet song
[00:13.00]Every gentle measure pulls the day along
[00:17.40]Warm acoustic echoes filling up the room
[00:21.80]Simple wooden melodies outlast the gloom`,
  },
  {
    id: 'track-4',
    title: 'Chromatic Drift',
    artist: 'Taro Vance',
    album: 'Signal & Pulse',
    genre: 'Electronic',
    duration: 24,
    year: 2026,
    coverPalette: ['#EC4899', '#4F46E5', '#131026'],
    coverPattern: 'prism-lines',
    source: 'builtin',
    synthPreset: 'synthwave',
    addedAt: BASE_TIME - 1000 * 60 * 60 * 24 * 4,
    lyrics: `[00:00.00]Analog currents humming in the dark
[00:03.80]Midnight frequencies ignite a quiet spark
[00:07.80]Parallel lines racing down the highway floor
[00:11.80]Every beat is opening another door
[00:15.80]Turn the dial brighter let the low end rise
[00:19.80]Static turns to color underneath the skies`,
  },
  {
    id: 'track-5',
    title: 'Blue Corner Trio',
    artist: 'Devon Brooks',
    album: 'Room 408',
    genre: 'Jazz',
    duration: 28,
    year: 2023,
    coverPalette: ['#60A5FA', '#3730A3', '#0F1020'],
    coverPattern: 'vinyl',
    source: 'builtin',
    synthPreset: 'jazz',
    addedAt: BASE_TIME - 1000 * 60 * 60 * 24 * 5,
    lyrics: `[00:00.00]Brushed cymbals whisper in the corner booth
[00:04.80]Upright bass walks gently through the evening truth
[00:09.50]Warm piano voicings bend a seventh chord
[00:14.20]Every quiet silence carries its reward
[00:19.00]Raindrops keep the tempo on the avenue
[00:23.50]Nothing sounds as honest as the midnight blue`,
  },
  {
    id: 'track-6',
    title: 'Paper Lanterns',
    artist: 'Sora Vale',
    album: 'Study Tapes',
    genre: 'Lo-Fi',
    duration: 30,
    year: 2025,
    coverPalette: ['#A855F7', '#F43F5E', '#1E1B3A'],
    coverPattern: 'orbit',
    source: 'builtin',
    synthPreset: 'lofi',
    addedAt: BASE_TIME - 1000 * 60 * 60 * 24 * 6,
    lyrics: `[00:00.00]Pages turn beneath a warm amber lamp
[00:05.00]Cassette wheels spin softly through the evening damp
[00:10.00]Dusty snare drums keep a calm steady pace
[00:15.20]Finding quiet focus in this little space
[00:20.40]Paper lanterns sway beyond the balcony
[00:25.20]Every mellow chord feels just like home to me`,
  },
  {
    id: 'track-7',
    title: 'Northbound Express',
    artist: 'Maren Solis',
    album: 'Velvet Hours',
    genre: 'Electronic',
    duration: 24,
    year: 2025,
    coverPalette: ['#FB7185', '#7C3AED', '#160F2E'],
    coverPattern: 'echo',
    source: 'builtin',
    synthPreset: 'synthwave',
    addedAt: BASE_TIME - 1000 * 60 * 60 * 24 * 7,
    lyrics: `[00:00.00]Station clocks are glowing through the misty night
[00:04.00]Steel tracks hum ahead into the fading light
[00:08.00]Headphones seal the chatter in the carriage car
[00:12.00]Every passing town is like a falling star
[00:16.00]Drifting north until the morning breaks the blue
[00:20.00]Carry every chorus safely home with you`,
  },
  {
    id: 'track-8',
    title: 'Dusk Over Pines',
    artist: 'Nora Lind',
    album: 'Morning Sketches',
    genre: 'Ambient',
    duration: 30,
    year: 2024,
    coverPalette: ['#34D399', '#1E3A8A', '#0D1321'],
    coverPattern: 'eclipse',
    source: 'builtin',
    synthPreset: 'ambient',
    addedAt: BASE_TIME - 1000 * 60 * 60 * 24 * 8,
    lyrics: `[00:00.00]Amber fades behind the silhouette of trees
[00:05.20]Cool mountain air is moving with the breeze
[00:10.40]Shadows lengthen softly on the cedar trail
[00:15.60]First bright evening stars begin to break the veil
[00:20.80]Let the timer carry you away to sleep
[00:25.80]Quiet forest harmonies are ours to keep`,
  },
];

export const SEED_PLAYLISTS: Playlist[] = [
  {
    id: 'pl-midnight',
    name: 'Midnight Focus',
    description: 'Warm electronic textures, lo-fi chords, and late-night instrumentals.',
    trackIds: ['track-1', 'track-4', 'track-6', 'track-7'],
    accentPalette: ['#FF455E', '#6D28D9'],
    createdAt: BASE_TIME - 1000 * 60 * 60 * 24 * 4,
    updatedAt: BASE_TIME - 1000 * 60 * 60 * 2,
  },
  {
    id: 'pl-unwind',
    name: 'Evening Unwind',
    description: 'Gentle acoustic sketches, mellow jazz, and ambient soundscapes for rest.',
    trackIds: ['track-2', 'track-3', 'track-5', 'track-8'],
    accentPalette: ['#38BDF8', '#4F46E5'],
    createdAt: BASE_TIME - 1000 * 60 * 60 * 24 * 6,
    updatedAt: BASE_TIME - 1000 * 60 * 60 * 5,
  },
];

export const SEED_PLAYED: PlayedEntry[] = [
  { trackId: 'track-1', playedAt: BASE_TIME - 1000 * 60 * 4 },
  { trackId: 'track-4', playedAt: BASE_TIME - 1000 * 60 * 22 },
  { trackId: 'track-5', playedAt: BASE_TIME - 1000 * 60 * 115 },
  { trackId: 'track-3', playedAt: BASE_TIME - 1000 * 60 * 185 },
];

export const GENRE_FILTERS = [
  'All',
  'Indie Pop',
  'Acoustic',
  'Jazz',
  'Electronic',
  'Lo-Fi',
  'Ambient',
] as const;

export const LOCAL_COVER_PALETTES: Array<[string, string, string]> = [
  ['#FF455E', '#7C3AED', '#131026'],
  ['#38BDF8', '#6366F1', '#0F172A'],
  ['#F59E0B', '#DC2626', '#1F1224'],
  ['#10B981', '#2563EB', '#0C1628'],
  ['#EC4899', '#8B5CF6', '#170E2E'],
  ['#FB923C', '#DB2777', '#1B0F26'],
];

export const COVER_PATTERNS: Track['coverPattern'][] = [
  'prism',
  'waves',
  'horizon',
  'vinyl',
  'orbit',
  'prism-lines',
  'echo',
  'eclipse',
];
