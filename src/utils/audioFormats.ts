/**
 * Comprehensive audio format registry, MIME type inference, lightweight
 * metadata parsers (ID3v1, FLAC Vorbis comments, OGG/Opus Vorbis comments),
 * and pure-TypeScript PCM/MIDI transcoders to playable stereo/mono WAV so the
 * player supports virtually every internal music file format directly in-browser.
 */

export const AUDIO_MIME_BY_EXT: Record<string, string> = {
  // Lossy mainstream
  mp3: 'audio/mpeg',
  mp2: 'audio/mpeg',
  mp1: 'audio/mpeg',
  m4a: 'audio/mp4',
  m4b: 'audio/mp4',
  m4p: 'audio/mp4',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  adts: 'audio/aac',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  ogx: 'audio/ogg',
  spx: 'audio/ogg',
  opus: 'audio/ogg; codecs=opus',
  webm: 'audio/webm',
  weba: 'audio/webm',
  wma: 'audio/x-ms-wma',
  asf: 'audio/x-ms-asf',
  ra: 'audio/vnd.rn-realaudio',
  ram: 'audio/x-pn-realaudio',
  rm: 'audio/x-pn-realaudio',
  amr: 'audio/amr',
  awb: 'audio/amr-wb',
  '3gp': 'audio/3gpp',
  '3g2': 'audio/3gpp2',
  ac3: 'audio/ac3',
  eac3: 'audio/eac3',
  dts: 'audio/vnd.dts',
  mpc: 'audio/x-musepack',
  mpplus: 'audio/x-musepack',
  // Lossless & uncompressed
  wav: 'audio/wav',
  wave: 'audio/wav',
  bwf: 'audio/wav',
  rf64: 'audio/wav',
  flac: 'audio/flac',
  fla: 'audio/flac',
  alac: 'audio/mp4',
  aiff: 'audio/aiff',
  aif: 'audio/aiff',
  aifc: 'audio/x-aiff',
  caf: 'audio/x-caf',
  au: 'audio/basic',
  snd: 'audio/basic',
  ape: 'audio/x-ape',
  wv: 'audio/x-wavpack',
  wvc: 'audio/x-wavpack',
  tta: 'audio/x-tta',
  tak: 'audio/x-tak',
  ofr: 'audio/x-optimfrog',
  ofs: 'audio/x-optimfrog',
  shn: 'audio/x-shorten',
  dsf: 'audio/x-dsf',
  dff: 'audio/x-dff',
  mka: 'audio/x-matroska',
  mkv: 'audio/x-matroska',
  pcm: 'audio/L16',
  raw: 'audio/L16',
  voc: 'audio/x-voc',
  // MIDI & tracker / sequence music
  mid: 'audio/midi',
  midi: 'audio/midi',
  kar: 'audio/midi',
  rmi: 'audio/midi',
  mod: 'audio/x-mod',
  xm: 'audio/x-xm',
  it: 'audio/x-it',
  s3m: 'audio/x-s3m',
};

export const SUPPORTED_AUDIO_EXTENSIONS = Object.keys(AUDIO_MIME_BY_EXT);

/**
 * Accept string for <input type="file"> covering standard MIME groups plus
 * all explicit music/audio file extensions (including ones OSes mark as generic).
 */
export const AUDIO_ACCEPT_ATTR = [
  'audio/*',
  'video/webm',
  'video/mp4',
  'application/ogg',
  ...SUPPORTED_AUDIO_EXTENSIONS.map((ext) => `.${ext}`),
].join(',');

export function getAudioExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  if (dot < 0 || dot === filename.length - 1) return '';
  return filename.slice(dot + 1).toLowerCase().trim();
}

export function getAudioFormatLabel(filename?: string, mimeType?: string): string {
  const ext = filename ? getAudioExtension(filename) : '';
  if (ext) {
    if (ext === 'aif' || ext === 'aifc') return 'AIFF';
    if (ext === 'mid' || ext === 'kar' || ext === 'rmi') return 'MIDI';
    if (ext === 'oga' || ext === 'ogx') return 'OGG';
    if (ext === 'wave') return 'WAV';
    if (ext === 'weba') return 'WEBM';
    if (ext === 'fla') return 'FLAC';
    return ext.toUpperCase();
  }
  if (mimeType) {
    if (mimeType.includes('mpeg')) return 'MP3';
    if (mimeType.includes('flac')) return 'FLAC';
    if (mimeType.includes('mp4')) return 'M4A';
    if (mimeType.includes('aac')) return 'AAC';
    if (mimeType.includes('opus')) return 'OPUS';
    if (mimeType.includes('ogg')) return 'OGG';
    if (mimeType.includes('wav')) return 'WAV';
    if (mimeType.includes('aiff')) return 'AIFF';
    if (mimeType.includes('midi')) return 'MIDI';
    if (mimeType.includes('webm')) return 'WEBM';
    if (mimeType.includes('wma')) return 'WMA';
  }
  return 'AUDIO';
}

export function inferAudioMimeType(filename: string, providedMime?: string): string {
  const ext = getAudioExtension(filename);
  const cleanProvided = (providedMime || '').trim().toLowerCase();
  if (cleanProvided && cleanProvided.startsWith('audio/') && cleanProvided !== 'audio/x-unknown') {
    return cleanProvided;
  }
  if (ext && AUDIO_MIME_BY_EXT[ext]) {
    return AUDIO_MIME_BY_EXT[ext];
  }
  if (cleanProvided.startsWith('video/webm')) return 'audio/webm';
  if (cleanProvided.startsWith('video/mp4')) return 'audio/mp4';
  if (cleanProvided === 'application/ogg') return 'audio/ogg';
  return 'audio/mpeg';
}

export function isAudioFile(file: { name: string; type?: string }): boolean {
  const mime = (file.type || '').toLowerCase();
  if (mime.startsWith('audio/')) return true;
  if (mime === 'application/ogg' || mime === 'application/x-flac' || mime === 'application/x-ogg') {
    return true;
  }
  const ext = getAudioExtension(file.name);
  return Boolean(ext && ext in AUDIO_MIME_BY_EXT);
}

/** Ensures a Blob always carries a clean audio MIME type for browser decoders. */
export function ensureTypedAudioBlob(blob: Blob, filename: string): Blob {
  const targetMime = inferAudioMimeType(filename, blob.type);
  if (blob.type === targetMime) return blob;
  return new Blob([blob], { type: targetMime });
}

export interface SimpleAudioTags {
  title?: string;
  artist?: string;
  album?: string;
  genre?: string;
  coverArt?: string;
}

const ID3V1_GENRES = [
  'Blues', 'Classic Rock', 'Country', 'Dance', 'Disco', 'Funk', 'Grunge', 'Hip-Hop',
  'Jazz', 'Metal', 'New Age', 'Oldies', 'Other', 'Pop', 'R&B', 'Rap', 'Reggae', 'Rock',
  'Techno', 'Industrial', 'Alternative', 'Ska', 'Death Metal', 'Pranks', 'Soundtrack',
  'Euro-Techno', 'Ambient', 'Trip-Hop', 'Vocal', 'Jazz+Funk', 'Fusion', 'Trance',
  'Classical', 'Instrumental', 'Acid', 'House', 'Game', 'Sound Clip', 'Gospel', 'Noise',
  'Alternative Rock', 'Bass', 'Soul', 'Punk', 'Space', 'Meditative', 'Instrumental Pop',
  'Instrumental Rock', 'Ethnic', 'Gothic', 'Darkwave', 'Techno-Industrial', 'Electronic',
  'Pop-Folk', 'Eurodance', 'Dream', 'Southern Rock', 'Comedy', 'Cult', 'Gangsta',
  'Top 40', 'Christian Rap', 'Pop/Funk', 'Jungle', 'Native American', 'Cabaret',
  'New Wave', 'Psychedelic', 'Rave', 'Showtunes', 'Trailer', 'Lo-Fi', 'Tribal',
  'Acid Punk', 'Acid Jazz', 'Polka', 'Retro', 'Musical', 'Rock & Roll', 'Hard Rock',
];

function decodeCleanAscii(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 0) break;
    out += String.fromCharCode(b);
  }
  return out.trim();
}

export function parseId3v1Bytes(tailBytes: Uint8Array): SimpleAudioTags {
  if (tailBytes.length < 128) return {};
  const start = tailBytes.length - 128;
  // "TAG"
  if (
    tailBytes[start] !== 0x54 ||
    tailBytes[start + 1] !== 0x41 ||
    tailBytes[start + 2] !== 0x47
  ) {
    return {};
  }
  const title = decodeCleanAscii(tailBytes.subarray(start + 3, start + 33));
  const artist = decodeCleanAscii(tailBytes.subarray(start + 33, start + 63));
  const album = decodeCleanAscii(tailBytes.subarray(start + 63, start + 93));
  const genreByte = tailBytes[start + 127];
  const genre = genreByte < ID3V1_GENRES.length ? ID3V1_GENRES[genreByte] : undefined;
  return {
    title: title || undefined,
    artist: artist || undefined,
    album: album || undefined,
    genre: genre || undefined,
  };
}

function parseVorbisCommentBlock(data: Uint8Array, offset: number, end: number): SimpleAudioTags {
  const tags: SimpleAudioTags = {};
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (offset + 4 > end) return tags;
  const vendorLen = view.getUint32(offset, true);
  let pos = offset + 4 + vendorLen;
  if (pos + 4 > end) return tags;
  const count = Math.min(256, view.getUint32(pos, true));
  pos += 4;
  const decoder = new TextDecoder('utf-8');

  for (let i = 0; i < count; i++) {
    if (pos + 4 > end) break;
    const len = view.getUint32(pos, true);
    pos += 4;
    if (pos + len > end) break;
    const str = decoder.decode(data.subarray(pos, pos + len));
    pos += len;
    const eq = str.indexOf('=');
    if (eq <= 0) continue;
    const key = str.slice(0, eq).toUpperCase();
    const val = str.slice(eq + 1).trim();
    if (!val) continue;
    if (key === 'TITLE' && !tags.title) tags.title = val;
    else if (key === 'ARTIST' && !tags.artist) tags.artist = val;
    else if (key === 'ALBUM' && !tags.album) tags.album = val;
    else if (key === 'GENRE' && !tags.genre) tags.genre = val;
  }
  return tags;
}

export function parseFlacTagsBytes(bytes: Uint8Array): SimpleAudioTags {
  const tags: SimpleAudioTags = {};
  // "fLaC"
  if (
    bytes.length < 8 ||
    bytes[0] !== 0x66 ||
    bytes[1] !== 0x4c ||
    bytes[2] !== 0x61 ||
    bytes[3] !== 0x43
  ) {
    return tags;
  }
  let pos = 4;
  while (pos + 4 <= bytes.length) {
    const header = bytes[pos];
    const isLast = (header & 0x80) !== 0;
    const blockType = header & 0x7f;
    const len = (bytes[pos + 1] << 16) | (bytes[pos + 2] << 8) | bytes[pos + 3];
    const blockStart = pos + 4;
    const blockEnd = Math.min(bytes.length, blockStart + len);
    if (blockType === 4 && blockStart + 8 <= blockEnd) {
      const vc = parseVorbisCommentBlock(bytes, blockStart, blockEnd);
      if (vc.title) tags.title = vc.title;
      if (vc.artist) tags.artist = vc.artist;
      if (vc.album) tags.album = vc.album;
      if (vc.genre) tags.genre = vc.genre;
    }
    pos = blockStart + len;
    if (isLast || len <= 0) break;
  }
  return tags;
}

export function parseOggVorbisTagsBytes(bytes: Uint8Array): SimpleAudioTags {
  // Scan first 64KB for Vorbis comment magic ("\x03vorbis") or OpusTags
  const max = Math.min(bytes.length - 8, 65536);
  for (let i = 0; i < max; i++) {
    // "\x03vorbis"
    if (
      bytes[i] === 0x03 &&
      bytes[i + 1] === 0x76 &&
      bytes[i + 2] === 0x6f &&
      bytes[i + 3] === 0x72 &&
      bytes[i + 4] === 0x62 &&
      bytes[i + 5] === 0x69 &&
      bytes[i + 6] === 0x73
    ) {
      return parseVorbisCommentBlock(bytes, i + 7, bytes.length);
    }
    // "OpusTags"
    if (
      bytes[i] === 0x4f &&
      bytes[i + 1] === 0x70 &&
      bytes[i + 2] === 0x75 &&
      bytes[i + 3] === 0x73 &&
      bytes[i + 4] === 0x54 &&
      bytes[i + 5] === 0x61 &&
      bytes[i + 6] === 0x67 &&
      bytes[i + 7] === 0x73
    ) {
      return parseVorbisCommentBlock(bytes, i + 8, bytes.length);
    }
  }
  return {};
}

function writeAscii(view: DataView, offset: number, text: string) {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

/** Wraps interleaved 16-bit little-endian PCM samples into a playable WAV ArrayBuffer. */
export function buildWavFromPcm16(
  pcm16: Int16Array,
  sampleRate: number,
  numChannels: number
): ArrayBuffer {
  const dataSize = pcm16.byteLength;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataSize, true);
  new Uint8Array(buffer, 44).set(new Uint8Array(pcm16.buffer, pcm16.byteOffset, pcm16.byteLength));
  return buffer;
}

/** Parse 80-bit IEEE 754 extended float (used in AIFF COMM chunk sample rate). */
function readExtended80(bytes: Uint8Array, offset: number): number {
  const exp = ((bytes[offset] & 0x7f) << 8) | bytes[offset + 1];
  let hi = 0;
  for (let i = 2; i < 6; i++) hi = hi * 256 + bytes[offset + i];
  let lo = 0;
  for (let i = 6; i < 10; i++) lo = lo * 256 + bytes[offset + i];
  if (exp === 0 && hi === 0 && lo === 0) return 0;
  const f = hi * Math.pow(2, exp - 16383 - 31) + lo * Math.pow(2, exp - 16383 - 63);
  return (bytes[offset] & 0x80) !== 0 ? -f : f;
}

/**
 * Pure-TS decoder converting uncompressed AIFF/AIFC (8/16/24/32-bit PCM, big-endian)
 * into a standard little-endian WAV ArrayBuffer playable in every browser.
 */
export function decodeAiffToWav(aiffBuffer: ArrayBuffer): { wav: ArrayBuffer; duration: number } | null {
  try {
    const bytes = new Uint8Array(aiffBuffer);
    const view = new DataView(aiffBuffer);
    if (bytes.length < 12) return null;
    const form = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    const kind = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (form !== 'FORM' || (kind !== 'AIFF' && kind !== 'AIFC')) return null;

    let channels = 0;
    let numFrames = 0;
    let sampleSize = 16;
    let sampleRate = 44100;
    let compression = 'NONE';
    let pcmOffset = -1;
    let pcmBytes = 0;

    let pos = 12;
    while (pos + 8 <= bytes.length) {
      const id = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
      const size = view.getUint32(pos + 4, false);
      const dataStart = pos + 8;

      if (id === 'COMM' && dataStart + 18 <= bytes.length) {
        channels = view.getUint16(dataStart, false);
        numFrames = view.getUint32(dataStart + 2, false);
        sampleSize = view.getUint16(dataStart + 6, false);
        const sr = readExtended80(bytes, dataStart + 8);
        if (sr > 1000 && sr < 384000) sampleRate = Math.round(sr);
        if (kind === 'AIFC' && dataStart + 22 <= bytes.length) {
          compression = String.fromCharCode(
            bytes[dataStart + 18],
            bytes[dataStart + 19],
            bytes[dataStart + 20],
            bytes[dataStart + 21]
          );
        }
      } else if (id === 'SSND' && dataStart + 8 <= bytes.length) {
        const ssndOffset = view.getUint32(dataStart, false);
        pcmOffset = dataStart + 8 + ssndOffset;
        pcmBytes = Math.max(0, size - 8 - ssndOffset);
      }

      pos = dataStart + size + (size % 2);
    }

    if (channels <= 0 || numFrames <= 0 || pcmOffset < 0 || pcmOffset >= bytes.length) {
      return null;
    }

    const isLittleEndian = compression === 'sowt';
    if (compression !== 'NONE' && compression !== 'sowt' && compression !== 'twos') {
      return null;
    }

    const bytesPerSample = Math.max(1, Math.ceil(sampleSize / 8));
    const maxSamples = Math.min(
      numFrames * channels,
      Math.floor(Math.min(pcmBytes, bytes.length - pcmOffset) / bytesPerSample)
    );
    const out = new Int16Array(maxSamples);

    for (let i = 0; i < maxSamples; i++) {
      const p = pcmOffset + i * bytesPerSample;
      if (bytesPerSample === 1) {
        out[i] = view.getInt8(p) << 8;
      } else if (bytesPerSample === 2) {
        out[i] = view.getInt16(p, isLittleEndian);
      } else if (bytesPerSample === 3) {
        const b0 = bytes[p];
        const b1 = bytes[p + 1];
        const b2 = bytes[p + 2];
        const val24 = isLittleEndian ? (b2 << 16) | (b1 << 8) | b0 : (b0 << 16) | (b1 << 8) | b2;
        const signed = val24 & 0x800000 ? val24 | ~0xffffff : val24;
        out[i] = signed >> 8;
      } else if (bytesPerSample === 4) {
        out[i] = view.getInt32(p, isLittleEndian) >> 16;
      }
    }

    const wav = buildWavFromPcm16(out, sampleRate, channels);
    return { wav, duration: maxSamples / (channels * sampleRate) };
  } catch {
    return null;
  }
}

/**
 * Pure-TS decoder converting Sun/NeXT .au / .snd audio (mu-law, 8/16-bit PCM)
 * into a playable WAV ArrayBuffer.
 */
export function decodeSunAuToWav(auBuffer: ArrayBuffer): { wav: ArrayBuffer; duration: number } | null {
  try {
    if (auBuffer.byteLength < 24) return null;
    const view = new DataView(auBuffer);
    // ".snd" = 0x2e736e64
    if (view.getUint32(0, false) !== 0x2e736e64) return null;
    const dataOffset = view.getUint32(4, false);
    const dataSize = view.getUint32(8, false);
    const encoding = view.getUint32(12, false);
    const sampleRate = view.getUint32(16, false) || 8000;
    const channels = Math.max(1, view.getUint32(20, false) || 1);
    if (dataOffset >= auBuffer.byteLength) return null;

    const available =
      dataSize === 0xffffffff
        ? auBuffer.byteLength - dataOffset
        : Math.min(dataSize, auBuffer.byteLength - dataOffset);

    let out: Int16Array;
    if (encoding === 1) {
      // 8-bit G.711 mu-law
      const bytes = new Uint8Array(auBuffer, dataOffset, available);
      out = new Int16Array(bytes.length);
      for (let i = 0; i < bytes.length; i++) {
        const u = ~bytes[i] & 0xff;
        const t = ((u & 0x0f) << 3) + 0x84;
        const shifted = t << ((u & 0x70) >> 4);
        out[i] = u & 0x80 ? 0x84 - shifted : shifted - 0x84;
      }
    } else if (encoding === 2) {
      // 8-bit linear PCM
      out = new Int16Array(available);
      for (let i = 0; i < available; i++) {
        out[i] = view.getInt8(dataOffset + i) << 8;
      }
    } else if (encoding === 3) {
      // 16-bit big-endian linear PCM
      const count = Math.floor(available / 2);
      out = new Int16Array(count);
      for (let i = 0; i < count; i++) {
        out[i] = view.getInt16(dataOffset + i * 2, false);
      }
    } else {
      return null;
    }

    const wav = buildWavFromPcm16(out, sampleRate, channels);
    return { wav, duration: out.length / (channels * sampleRate) };
  } catch {
    return null;
  }
}

interface MidiNoteEvent {
  note: number;
  startSec: number;
  endSec: number;
  velocity: number;
}

/**
 * Lightweight Standard MIDI File (.mid/.midi/.kar) synthesizer that renders
 * multi-track polyphonic MIDI note events into a warm electric-piano WAV stream.
 */
export function decodeMidiToWav(midiBuffer: ArrayBuffer): { wav: ArrayBuffer; duration: number } | null {
  try {
    const bytes = new Uint8Array(midiBuffer);
    const view = new DataView(midiBuffer);
    if (bytes.length < 14) return null;
    // "MThd"
    if (String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== 'MThd') return null;
    const headerLen = view.getUint32(4, false);
    const numTracks = view.getUint16(10, false);
    const division = view.getUint16(12, false);
    const ppq = division > 0 && (division & 0x8000) === 0 ? division : 480;

    let pos = 8 + headerLen;
    let usPerQuarter = 500000; // 120 BPM default
    const notes: MidiNoteEvent[] = [];

    const readVarLen = (end: number): { value: number; next: number } => {
      let value = 0;
      let i = pos;
      for (let k = 0; k < 4 && i < end; k++) {
        const b = bytes[i++];
        value = (value << 7) | (b & 0x7f);
        if ((b & 0x80) === 0) break;
      }
      return { value, next: i };
    };

    for (let t = 0; t < numTracks && pos + 8 <= bytes.length; t++) {
      const id = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
      const len = view.getUint32(pos + 4, false);
      pos += 8;
      const trackEnd = Math.min(bytes.length, pos + len);
      if (id !== 'MTrk') {
        pos = trackEnd;
        continue;
      }

      let sec = 0;
      let runningStatus = 0;
      const active = new Map<number, { startSec: number; velocity: number }>();

      while (pos < trackEnd) {
        const dt = readVarLen(trackEnd);
        pos = dt.next;
        sec += (dt.value / ppq) * (usPerQuarter / 1_000_000);
        if (pos >= trackEnd) break;

        let status = bytes[pos];
        if (status < 0x80) {
          status = runningStatus;
        } else {
          pos++;
          if (status < 0xf0) runningStatus = status;
        }

        const cmd = status & 0xf0;
        const ch = status & 0x0f;

        if (cmd === 0x90 && pos + 1 < trackEnd) {
          const note = bytes[pos++];
          const vel = bytes[pos++];
          if (ch === 9) continue; // Skip raw percussion pitch mapping
          if (vel > 0) {
            active.set(ch * 128 + note, { startSec: sec, velocity: vel / 127 });
          } else {
            const on = active.get(ch * 128 + note);
            if (on) {
              notes.push({ note, startSec: on.startSec, endSec: sec, velocity: on.velocity });
              active.delete(ch * 128 + note);
            }
          }
        } else if (cmd === 0x80 && pos + 1 < trackEnd) {
          const note = bytes[pos++];
          pos++;
          const on = active.get(ch * 128 + note);
          if (on) {
            notes.push({ note, startSec: on.startSec, endSec: sec, velocity: on.velocity });
            active.delete(ch * 128 + note);
          }
        } else if ((cmd === 0xa0 || cmd === 0xb0 || cmd === 0xe0) && pos + 1 < trackEnd) {
          pos += 2;
        } else if ((cmd === 0xc0 || cmd === 0xd0) && pos < trackEnd) {
          pos += 1;
        } else if (status === 0xff && pos < trackEnd) {
          const metaType = bytes[pos++];
          const ml = readVarLen(trackEnd);
          pos = ml.next;
          if (metaType === 0x51 && ml.value === 3 && pos + 3 <= trackEnd) {
            usPerQuarter = (bytes[pos] << 16) | (bytes[pos + 1] << 8) | bytes[pos + 2];
          }
          pos = Math.min(trackEnd, pos + ml.value);
        } else if ((status === 0xf0 || status === 0xf7) && pos < trackEnd) {
          const sl = readVarLen(trackEnd);
          pos = Math.min(trackEnd, sl.next + sl.value);
        } else {
          break;
        }
      }

      // Close hanging notes
      active.forEach((on, key) => {
        notes.push({ note: key % 128, startSec: on.startSec, endSec: sec + 0.5, velocity: on.velocity });
      });
      pos = trackEnd;
    }

    if (notes.length === 0) return null;

    // Cap rendered duration at 5 minutes for safety in browser memory
    const rawDuration = Math.max(...notes.map((n) => n.endSec)) + 0.4;
    const duration = Math.min(300, Math.max(0.5, rawDuration));
    const sampleRate = 22050;
    const totalFrames = Math.floor(sampleRate * duration);
    const mix = new Float32Array(totalFrames);

    for (const ev of notes) {
      if (ev.startSec >= duration) continue;
      const startFrame = Math.floor(ev.startSec * sampleRate);
      const endFrame = Math.min(totalFrames, Math.floor(Math.min(duration, ev.endSec + 0.25) * sampleRate));
      const freq = 440 * Math.pow(2, (ev.note - 69) / 12);
      const twoPiF = Math.PI * 2 * freq;
      const amp = ev.velocity * 0.22;
      const len = endFrame - startFrame;
      for (let i = 0; i < len; i++) {
        const t = i / sampleRate;
        const attack = Math.min(1, t / 0.012);
        const release = i > len - 1800 ? Math.max(0, (len - i) / 1800) : 1;
        const decay = Math.exp(-t * 2.1);
        const sample = (Math.sin(twoPiF * t) + 0.3 * Math.sin(twoPiF * 2 * t) * Math.exp(-t * 4)) * attack * decay * release * amp;
        mix[startFrame + i] += sample;
      }
    }

    // Soft limit normalize to stereo Int16
    let peak = 0.01;
    for (let i = 0; i < mix.length; i++) {
      const a = Math.abs(mix[i]);
      if (a > peak) peak = a;
    }
    const norm = peak > 0.9 ? 0.9 / peak : 1;
    const pcm = new Int16Array(totalFrames * 2);
    for (let i = 0; i < totalFrames; i++) {
      const v = Math.max(-32767, Math.min(32767, Math.round(mix[i] * norm * 32767)));
      pcm[i * 2] = v;
      pcm[i * 2 + 1] = v;
    }

    return { wav: buildWavFromPcm16(pcm, sampleRate, 2), duration };
  } catch {
    return null;
  }
}

/** Converts a Web Audio AudioBuffer into a playable stereo/mono WAV Blob. */
export function audioBufferToWavBlob(audioBuffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, audioBuffer.numberOfChannels);
  const sampleRate = audioBuffer.sampleRate;
  const length = audioBuffer.length;
  const pcm = new Int16Array(length * numChannels);

  const chData: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    chData.push(audioBuffer.getChannelData(c));
  }

  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const s = Math.max(-1, Math.min(1, chData[c][i]));
      pcm[i * numChannels + c] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
  }

  return new Blob([buildWavFromPcm16(pcm, sampleRate, numChannels)], { type: 'audio/wav' });
}

/**
 * Attempts to convert any audio file into a universally playable WAV Blob
 * when the browser's <audio> tag cannot decode the raw container/codec directly.
 */
export async function transcodeFallbackToPlayableBlob(
  blob: Blob,
  filename: string
): Promise<{ blob: Blob; duration?: number } | null> {
  const ext = getAudioExtension(filename);
  const buffer = await blob.arrayBuffer();

  // 1. Pure-TS decoders for common non-native browser formats
  if (ext === 'aiff' || ext === 'aif' || ext === 'aifc') {
    const res = decodeAiffToWav(buffer);
    if (res) return { blob: new Blob([res.wav], { type: 'audio/wav' }), duration: res.duration };
  }
  if (ext === 'au' || ext === 'snd') {
    const res = decodeSunAuToWav(buffer);
    if (res) return { blob: new Blob([res.wav], { type: 'audio/wav' }), duration: res.duration };
  }
  if (ext === 'mid' || ext === 'midi' || ext === 'kar' || ext === 'rmi') {
    const res = decodeMidiToWav(buffer);
    if (res) return { blob: new Blob([res.wav], { type: 'audio/wav' }), duration: res.duration };
  }

  // 2. Fallback: Web Audio API decodeAudioData (handles some codecs/containers HTMLAudioElement rejects)
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    const ctx = new AudioCtx();
    try {
      const decoded = await ctx.decodeAudioData(buffer.slice(0));
      const wavBlob = audioBufferToWavBlob(decoded);
      return { blob: wavBlob, duration: decoded.duration };
    } finally {
      void ctx.close().catch(() => undefined);
    }
  } catch {
    return null;
  }
}

export function canBrowserQuickCheck(ext: string): boolean {
  // Always convert MIDI/AU/AIFF proactively if native <audio> doesn't claim support
  return ext === 'mid' || ext === 'midi' || ext === 'kar' || ext === 'rmi' || ext === 'au' || ext === 'snd' || ext === 'aiff' || ext === 'aif' || ext === 'aifc';
}
