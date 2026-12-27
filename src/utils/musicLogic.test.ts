import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEqCurvePath,
  calculateFadeMultiplier,
  filterAndSortTracks,
  formatRelativeTime,
  formatSleepCountdown,
  formatTime,
  getActiveLyricIndex,
  getNextTrackIndex,
  groupByAlbum,
  groupByArtist,
  parseAudioFilename,
  parseLrcLyrics,
} from './musicLogic';
import type { Track } from '../types/music';

const sampleTracks: Track[] = [
  {
    id: '1',
    title: 'Neon Horizon',
    artist: 'Sora Vale',
    album: 'Afterlight',
    genre: 'Electronic',
    duration: 215,
    coverPalette: ['#111', '#222', '#333'],
    coverPattern: 'prism',
    source: 'builtin',
    addedAt: 200,
    lyrics: '',
  },
  {
    id: '2',
    title: 'Amber Rain',
    artist: 'Clara Jensen',
    album: 'Quiet Windows',
    genre: 'Acoustic',
    duration: 184,
    coverPalette: ['#111', '#222', '#333'],
    coverPattern: 'waves',
    source: 'builtin',
    addedAt: 300,
    lyrics: '',
  },
  {
    id: '3',
    title: 'Blue Note Cafe',
    artist: 'Sora Vale',
    album: 'Afterlight',
    genre: 'Jazz',
    duration: 260,
    coverPalette: ['#111', '#222', '#333'],
    coverPattern: 'vinyl',
    source: 'local',
    addedAt: 100,
    lyrics: '',
  },
];

test('formatTime formats mm:ss and clamps invalid values', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(76), '1:16');
  assert.equal(formatTime(260), '4:20');
  assert.equal(formatTime(-5), '0:00');
  assert.equal(formatTime(Number.NaN), '0:00');
});

test('formatSleepCountdown formats mm:ss and hh:mm:ss', () => {
  assert.equal(formatSleepCountdown(0), '00:00');
  assert.equal(formatSleepCountdown(90), '01:30');
  assert.equal(formatSleepCountdown(3665), '1:01:05');
});

test('formatRelativeTime produces clean human strings', () => {
  const now = 1_000_000_000;
  assert.equal(formatRelativeTime(now - 10_000, now), 'Just now');
  assert.equal(formatRelativeTime(now - 4 * 60_000, now), '4 min ago');
  assert.equal(formatRelativeTime(now - 3 * 3600_000, now), '3 hr ago');
  assert.equal(formatRelativeTime(now - 26 * 3600_000, now), 'Yesterday');
});

test('parseLrcLyrics parses synced timestamps, metadata, and plain fallback', () => {
  const synced = parseLrcLyrics(
    '[ar:Test]\n[00:12.50]Second line\n[00:04.00]First line\n[00:20.00][00:40.00]Chorus'
  );
  assert.equal(synced.length, 4);
  assert.equal(synced[0].text, 'First line');
  assert.equal(synced[0].time, 4);
  assert.equal(synced[1].time, 12.5);
  assert.equal(synced[3].time, 40);

  const plain = parseLrcLyrics('Line one\n\nLine two');
  assert.equal(plain.length, 2);
  assert.equal(plain[0].time, null);
});

test('getActiveLyricIndex tracks playback timestamp accurately', () => {
  const lines = parseLrcLyrics('[00:02.00]Intro\n[00:08.00]Verse\n[00:15.00]Chorus');
  assert.equal(getActiveLyricIndex(lines, 0.5), -1);
  assert.equal(getActiveLyricIndex(lines, 2.0), 0);
  assert.equal(getActiveLyricIndex(lines, 10.2), 1);
  assert.equal(getActiveLyricIndex(lines, 20), 2);
});

test('filterAndSortTracks filters by query and genre and sorts', () => {
  assert.deepEqual(
    filterAndSortTracks(sampleTracks, '', 'All', 'title').map((t) => t.id),
    ['2', '3', '1']
  );
  assert.deepEqual(
    filterAndSortTracks(sampleTracks, 'sora', 'All', 'duration').map((t) => t.id),
    ['3', '1']
  );
  assert.deepEqual(
    filterAndSortTracks(sampleTracks, '', 'Acoustic', 'recent').map((t) => t.id),
    ['2']
  );
});

test('getNextTrackIndex handles repeat, wraparound, and shuffle', () => {
  assert.equal(getNextTrackIndex(0, 3, false, 'off', 1), 1);
  assert.equal(getNextTrackIndex(2, 3, false, 'off', 1), null);
  assert.equal(getNextTrackIndex(2, 3, false, 'all', 1), 0);
  assert.equal(getNextTrackIndex(0, 3, false, 'all', -1), 2);
  const shuffled = getNextTrackIndex(1, 4, true, 'off', 1, 0.5);
  assert.notEqual(shuffled, 1);
  assert.ok(shuffled !== null && shuffled >= 0 && shuffled < 4);
});

test('calculateFadeMultiplier computes gentle sleep timer fade-out', () => {
  assert.equal(calculateFadeMultiplier(30, 15, true), 1);
  assert.equal(calculateFadeMultiplier(7.5, 15, true), 0.25);
  assert.equal(calculateFadeMultiplier(0, 15, true), 0);
  assert.equal(calculateFadeMultiplier(5, 15, false), 1);
});

test('parseAudioFilename extracts artist and title cleanly', () => {
  assert.deepEqual(parseAudioFilename('01 - Clara Jensen - Amber Rain.mp3'), {
    artist: 'Clara Jensen',
    title: 'Amber Rain',
  });
  assert.deepEqual(parseAudioFilename('02. Midnight Echo - Dreaming.flac'), {
    artist: 'Midnight Echo',
    title: 'Dreaming',
  });
  assert.deepEqual(parseAudioFilename('acoustic_sketch_demo.wav'), {
    artist: 'Unknown Artist',
    title: 'acoustic sketch demo',
  });
});

test('groupByAlbum and groupByArtist aggregate tracks properly', () => {
  const albums = groupByAlbum(sampleTracks);
  assert.equal(albums.length, 2);
  const afterlight = albums.find((a) => a.name === 'Afterlight');
  assert.equal(afterlight?.tracks.length, 2);
  assert.equal(afterlight?.totalDuration, 475);

  const artists = groupByArtist(sampleTracks);
  assert.equal(artists.length, 2);
  assert.equal(artists.find((a) => a.name === 'Sora Vale')?.tracks.length, 2);
});

test('buildEqCurvePath produces valid SVG path commands', () => {
  const { path, areaPath, points } = buildEqCurvePath([0, 3, -3, 6, 0, -2, 4, 2, 0, 1], 600, 180);
  assert.equal(points.length, 10);
  assert.ok(path.startsWith('M '));
  assert.ok(path.includes(' C '));
  assert.ok(areaPath.endsWith(' Z'));
});
