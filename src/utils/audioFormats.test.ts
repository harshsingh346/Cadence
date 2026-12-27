import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWavFromPcm16,
  decodeAiffToWav,
  decodeMidiToWav,
  decodeSunAuToWav,
  getAudioFormatLabel,
  inferAudioMimeType,
  isAudioFile,
  parseFlacTagsBytes,
  parseId3v1Bytes,
  parseOggVorbisTagsBytes,
} from './audioFormats';

test('isAudioFile accepts wide spectrum of music file extensions and MIME types', () => {
  const names = [
    'song.mp3',
    'master.flac',
    'demo.wav',
    'live.m4a',
    'studio.alac',
    'track.aiff',
    'loop.aif',
    'voice.opus',
    'podcast.ogg',
    'old.wma',
    'rip.ape',
    'pack.wv',
    'score.mid',
    'theme.midi',
    'hi-res.dsf',
    'audio.mka',
    'clip.webm',
    'phone.amr',
    'old.au',
    'movie-audio.3gp',
  ];
  for (const name of names) {
    assert.equal(isAudioFile({ name, type: '' }), true, `Expected ${name} to be accepted`);
  }
  assert.equal(isAudioFile({ name: 'notes.txt', type: 'text/plain' }), false);
  assert.equal(isAudioFile({ name: 'mystery.bin', type: 'audio/mpeg' }), true);
});

test('inferAudioMimeType maps extension MIME types when OS sends blank or generic type', () => {
  assert.equal(inferAudioMimeType('track.flac', ''), 'audio/flac');
  assert.equal(inferAudioMimeType('track.aif', 'application/octet-stream'), 'audio/aiff');
  assert.equal(inferAudioMimeType('track.opus', ''), 'audio/ogg; codecs=opus');
  assert.equal(inferAudioMimeType('track.mid', ''), 'audio/midi');
  assert.equal(inferAudioMimeType('track.mp3', 'audio/mpeg'), 'audio/mpeg');
});

test('getAudioFormatLabel normalizes display labels', () => {
  assert.equal(getAudioFormatLabel('song.aif'), 'AIFF');
  assert.equal(getAudioFormatLabel('song.mid'), 'MIDI');
  assert.equal(getAudioFormatLabel('song.flac'), 'FLAC');
  assert.equal(getAudioFormatLabel('song.oga'), 'OGG');
  assert.equal(getAudioFormatLabel('song.wv'), 'WV');
});

test('parseId3v1Bytes decodes title, artist, album, and genre', () => {
  const buf = new Uint8Array(128);
  const enc = new TextEncoder();
  buf.set(enc.encode('TAG'), 0);
  buf.set(enc.encode('Night Train'), 3);
  buf.set(enc.encode('Miles Trio'), 33);
  buf.set(enc.encode('Blue Sessions'), 63);
  buf[127] = 8; // Jazz
  const tags = parseId3v1Bytes(buf);
  assert.equal(tags.title, 'Night Train');
  assert.equal(tags.artist, 'Miles Trio');
  assert.equal(tags.album, 'Blue Sessions');
  assert.equal(tags.genre, 'Jazz');
});

test('parseFlacTagsBytes parses Vorbis comment block', () => {
  const enc = new TextEncoder();
  const vendor = enc.encode('libFLAC');
  const c1 = enc.encode('TITLE=Crystal Lake');
  const c2 = enc.encode('ARTIST=Aria Kim');
  const c3 = enc.encode('ALBUM=North Shore');
  const blockLen = 4 + vendor.length + 4 + (4 + c1.length) + (4 + c2.length) + (4 + c3.length);
  const buf = new Uint8Array(4 + 4 + blockLen);
  const view = new DataView(buf.buffer);
  buf.set(enc.encode('fLaC'), 0);
  buf[4] = 0x84; // last block + type 4 (VORBIS_COMMENT)
  buf[5] = (blockLen >> 16) & 0xff;
  buf[6] = (blockLen >> 8) & 0xff;
  buf[7] = blockLen & 0xff;
  let p = 8;
  view.setUint32(p, vendor.length, true);
  p += 4;
  buf.set(vendor, p);
  p += vendor.length;
  view.setUint32(p, 3, true);
  p += 4;
  for (const c of [c1, c2, c3]) {
    view.setUint32(p, c.length, true);
    p += 4;
    buf.set(c, p);
    p += c.length;
  }
  const tags = parseFlacTagsBytes(buf);
  assert.equal(tags.title, 'Crystal Lake');
  assert.equal(tags.artist, 'Aria Kim');
  assert.equal(tags.album, 'North Shore');
});

test('parseOggVorbisTagsBytes parses OpusTags header', () => {
  const enc = new TextEncoder();
  const vendor = enc.encode('libopus');
  const c1 = enc.encode('TITLE=Warm Echo');
  const buf = new Uint8Array(12 + 8 + 4 + vendor.length + 4 + 4 + c1.length);
  const view = new DataView(buf.buffer);
  buf.set(enc.encode('OpusTags'), 12);
  let p = 20;
  view.setUint32(p, vendor.length, true);
  p += 4;
  buf.set(vendor, p);
  p += vendor.length;
  view.setUint32(p, 1, true);
  p += 4;
  view.setUint32(p, c1.length, true);
  p += 4;
  buf.set(c1, p);
  assert.equal(parseOggVorbisTagsBytes(buf).title, 'Warm Echo');
});

test('decodeAiffToWav converts big-endian 16-bit PCM AIFF to playable RIFF WAV', () => {
  // Construct minimal 4-frame stereo 16-bit AIFF @ 44100 Hz
  const numFrames = 4;
  const channels = 2;
  const pcmLen = numFrames * channels * 2;
  const totalSize = 12 + 8 + 18 + 8 + 8 + pcmLen;
  const ab = new ArrayBuffer(totalSize);
  const bytes = new Uint8Array(ab);
  const view = new DataView(ab);
  const ascii = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) bytes[o + i] = s.charCodeAt(i);
  };
  ascii(0, 'FORM');
  view.setUint32(4, totalSize - 8, false);
  ascii(8, 'AIFF');
  ascii(12, 'COMM');
  view.setUint32(16, 18, false);
  view.setUint16(20, channels, false);
  view.setUint32(22, numFrames, false);
  view.setUint16(26, 16, false);
  // 80-bit extended representation of 44100.0 = 0x400EAC44000000000000
  bytes[28] = 0x40;
  bytes[29] = 0x0e;
  bytes[30] = 0xac;
  bytes[31] = 0x44;
  ascii(38, 'SSND');
  view.setUint32(42, 8 + pcmLen, false);
  view.setUint32(46, 0, false);
  view.setUint32(50, 0, false);
  view.setInt16(54, 12345, false);

  const res = decodeAiffToWav(ab);
  assert.ok(res !== null);
  const outView = new DataView(res.wav);
  assert.equal(String.fromCharCode(...new Uint8Array(res.wav, 0, 4)), 'RIFF');
  assert.equal(outView.getInt16(44, true), 12345);
});

test('decodeSunAuToWav converts 16-bit big-endian AU audio to WAV', () => {
  const ab = new ArrayBuffer(28);
  const view = new DataView(ab);
  view.setUint32(0, 0x2e736e64, false); // ".snd"
  view.setUint32(4, 24, false);
  view.setUint32(8, 4, false);
  view.setUint32(12, 3, false); // 16-bit linear PCM
  view.setUint32(16, 16000, false);
  view.setUint32(20, 1, false);
  view.setInt16(24, 5000, false);
  view.setInt16(26, -5000, false);
  const res = decodeSunAuToWav(ab);
  assert.ok(res !== null);
  assert.equal(new DataView(res.wav).getInt16(44, true), 5000);
});

test('decodeMidiToWav synthesizes a playable WAV from a minimal Standard MIDI File', () => {
  const trackEvents = new Uint8Array([
    0x00, 0x90, 60, 100, // delta 0: note on C4
    0x83, 0x60, 0x80, 60, 0, // delta 480 (1 beat): note off C4
    0x00, 0xff, 0x2f, 0x00, // end of track
  ]);
  const ab = new ArrayBuffer(14 + 8 + trackEvents.length);
  const bytes = new Uint8Array(ab);
  const view = new DataView(ab);
  const ascii = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) bytes[o + i] = s.charCodeAt(i);
  };
  ascii(0, 'MThd');
  view.setUint32(4, 6, false);
  view.setUint16(8, 0, false);
  view.setUint16(10, 1, false);
  view.setUint16(12, 480, false);
  ascii(14, 'MTrk');
  view.setUint32(18, trackEvents.length, false);
  bytes.set(trackEvents, 22);
  const res = decodeMidiToWav(ab);
  assert.ok(res !== null);
  assert.equal(String.fromCharCode(...new Uint8Array(res.wav, 0, 4)), 'RIFF');
  assert.ok(res.duration > 0.5);
});

test('buildWavFromPcm16 produces valid header length', () => {
  const wav = buildWavFromPcm16(new Int16Array([0, 100, -100, 0]), 44100, 2);
  assert.equal(wav.byteLength, 44 + 8);
});
